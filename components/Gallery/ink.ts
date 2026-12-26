// Draws the gallery's glyphs with WebGL 2. Every form is a signed distance
// field (scripts/build-gallery-ink.mjs), so one shader draws it at any size
// and flows it into the next form. The files load in batches of a few kanji,
// only when something asks for them.

import { ANCIENT_CELL, INK_BATCH, INK_COLS, inkFile, TODAY_CELL } from "@/lib/gallery/kanji";

/** Bigger than this (CSS px), a glyph is read with a smooth cubic filter. */
const LARGE = 190;
const FLOATS = 8;

const VERTEX = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec3 box;    // centre x, y and size, device px
layout(location=2) in vec4 state;  // glyph index, age, ink 0-1, opacity (+2: large)
uniform vec2 view;
out vec2 uv; out vec2 noiseAt; flat out vec4 s; flat out vec2 cell;
void main() {
  s = state; uv = corner; noiseAt = corner * 3. + state.x * 7.3;
  cell = vec2(mod(state.x, ${INK_COLS}.), floor(state.x / ${INK_COLS}.));
  vec2 p = (box.xy + (corner - .5) * box.z) / view * 2. - 1.;
  gl_Position = vec4(p.x, -p.y, 0, 1);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D ancient, today; uniform vec3 ink;
in vec2 uv, noiseAt; flat in vec4 s; flat in vec2 cell; out vec4 color;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
// One bilinear read inside the glyph's cell of side z.
vec4 tap(sampler2D t, float z, vec2 c) {
  return textureLod(t, (cell * z + clamp(c, .5, z - .5)) / vec2(textureSize(t, 0)), 0.);
}
// Cubic B-spline in four bilinear reads.
vec4 cubic(sampler2D t, float z) {
  vec2 c = uv * z, f = fract(c - .5), i = c - f;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f * f + 3. * f * f * f) / 6., w3 = f * f * f / 6., w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, a = i - 1. + w1 / g0, b = i + 1. + w3 / g1;
  return (tap(t, z, a) * g0.x + tap(t, z, vec2(b.x, a.y)) * g1.x) * g0.y + (tap(t, z, vec2(a.x, b.y)) * g0.x + tap(t, z, b) * g1.x) * g1.y;
}
void main() {
  bool large = s.w > 1.5;
  vec4 d4 = large
    ? vec4(cubic(ancient, ${ANCIENT_CELL}.).rgb, cubic(today, ${TODAY_CELL}.).r)
    : vec4(tap(ancient, ${ANCIENT_CELL}., uv * ${ANCIENT_CELL}.).rgb, tap(today, ${TODAY_CELL}., uv * ${TODAY_CELL}.).r);
  d4 = .5 + .2 * atanh(clamp(d4 * 2. - 1., -.995, .995)); // undo the tanh packing
  float age = clamp(s.y, 0., 3.), i = min(floor(age), 2.), f = age - i, flow = 4. * f * (1. - f);
  float d = i < .5 ? mix(d4.x, d4.y, f) : i < 1.5 ? mix(d4.y, d4.z, f) : mix(d4.z, d4.w, f);
  // Between two forms the ink swells and roughens; arriving, it soaks in from the middle of the strokes.
  float soak = s.z, grain = noise(noiseAt * 2.) * .65 + noise(noiseAt * 7.) * .35, wet = 4. * soak * (1. - soak);
  d += (grain - .5) * (.05 * flow + .34 * wet);
  float edge = .5 - .055 * flow + (1. - soak) * .62;
  float aa = max(fwidth(d) * .75, .0008) + .012 * flow + .05 * wet;
  float a = smoothstep(edge - aa, edge + aa, d) * min(1., soak * 4.) * (large ? .93 + .1 * grain : 1.) * fract(s.w);
  color = vec4(ink, 1.) * clamp(a, 0., 1.);
}`;

export interface Glyph {
    /** Gallery index. */
    i: number;
    /** Centre and size in CSS px. */
    x: number;
    y: number;
    size: number;
    age: number;
    /** 0 dry paper, 1 all the ink. */
    soak: number;
    opacity: number;
}

type InkState = "loading" | "ready" | "failed";

/** Null when the browser has no WebGL 2 (or its textures are too small). */
export function createInk(canvas: HTMLCanvasElement, count: number, onChange: (indexes: number[]) => void) {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    const rows = Math.ceil(count / INK_COLS);
    if (!gl || gl.isContextLost() || gl.getParameter(gl.MAX_TEXTURE_SIZE) < TODAY_CELL * Math.max(INK_COLS, rows)) return null;

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("Gallery ink:", gl.getProgramInfoLog(program));
        return null;
    }
    gl.useProgram(program);
    const uView = gl.getUniformLocation(program, "view");
    const uInk = gl.getUniformLocation(program, "ink");

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const corners = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // The gallery, plus the four small forms on the timeline.
    const data = new Float32Array((count + 4) * FLOATS);
    const instances = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (const [location, size] of [[1, 3], [2, 4]] as const) {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, FLOATS * 4, (location - 1) * 16);
        gl.vertexAttribDivisor(location, 1);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Empty textures (zero = far outside the ink); batches are copied in as they arrive.
    const textures = ([["ancient", ANCIENT_CELL], ["today", TODAY_CELL]] as const).map(([kind, cell], unit) => {
        const texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texStorage2D(gl.TEXTURE_2D, 1, kind === "today" ? gl.R8 : gl.RGB8, cell * INK_COLS, cell * rows);
        for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
        for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
        gl.uniform1i(gl.getUniformLocation(program, kind), unit);
        return { kind, cell, unit, texture, format: kind === "today" ? gl.RED : gl.RGB };
    });
    // The files hold distances, not colours: take the bytes as they are.
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

    const states = new Map<number, InkState>();
    const batchOf = (i: number) => Math.floor(i / INK_BATCH);
    const abort = new AbortController();

    async function fetchImage(url: string): Promise<ImageBitmap> {
        const response = await fetch(url, { signal: abort.signal });
        if (!response.ok) throw new Error(`${url}: ${response.status}`);
        return createImageBitmap(await response.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    }

    async function load(batch: number) {
        states.set(batch, "loading");
        const indexes = Array.from({ length: INK_BATCH }, (_, k) => batch * INK_BATCH + k).filter((i) => i < count);
        try {
            await Promise.all(
                textures.map(async (t) => {
                    const url = inkFile(t.kind, batch);
                    const image = await fetchImage(url).catch((error) => {
                        if (abort.signal.aborted) throw error;
                        return fetchImage(url); // once more
                    });
                    if (!abort.signal.aborted) {
                        const first = batch * INK_BATCH;
                        gl!.activeTexture(gl!.TEXTURE0 + t.unit);
                        gl!.texSubImage2D(gl!.TEXTURE_2D, 0, (first % INK_COLS) * t.cell, Math.floor(first / INK_COLS) * t.cell, t.format, gl!.UNSIGNED_BYTE, image);
                    }
                    image.close();
                }),
            );
            states.set(batch, "ready");
        } catch {
            states.set(batch, "failed");
        }
        if (!abort.signal.aborted) onChange(indexes);
    }

    return {
        ready: (i: number) => states.get(batchOf(i)) === "ready",
        failed: (i: number) => states.get(batchOf(i)) === "failed",
        /** Loads the batch a kanji is in, once. */
        need(i: number) {
            const batch = batchOf(i);
            if (!states.has(batch)) void load(batch);
        },
        /** Tries the failed batches again (the connection came back). */
        retry() {
            for (const [batch, state] of states) if (state === "failed") void load(batch);
        },
        draw(glyphs: Glyph[], width: number, height: number, dpr: number, ink: readonly [number, number, number]) {
            let n = 0;
            for (const g of glyphs) {
                const half = g.size / 2;
                if (g.soak < 0.004 || g.x + half < 0 || g.y + half < 0 || g.x - half > width || g.y - half > height) continue;
                data.set([g.x * dpr, g.y * dpr, g.size * dpr, 0, g.i, g.age, g.soak, (g.size > LARGE ? 2 : 0) + Math.min(g.opacity, 0.999)], n * FLOATS);
                n++;
            }
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform2f(uView, canvas.width, canvas.height);
            gl.uniform3f(uInk, ...ink);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n * FLOATS));
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
        },
        destroy() {
            abort.abort();
            for (const t of textures) gl.deleteTexture(t.texture);
            gl.deleteBuffer(corners);
            gl.deleteBuffer(instances);
            gl.deleteVertexArray(vao);
            gl.deleteProgram(program);
        },
    };
}

export type Ink = NonNullable<ReturnType<typeof createInk>>;
