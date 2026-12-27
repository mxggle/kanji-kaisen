// Builds public/gallery/<version>/*.webp: the glyphs of the home page gallery as
// signed distance fields, so one shader can flow any form into the next at any
// size (components/Gallery/ink.ts).
//
//   ancient-NN.webp  oracle, bronze and seal forms in R, G and B (from public/ancient)
//   today-NN.webp    the print form (Shippori Mincho B1 600, from Google Fonts)
//   wall-*.webp      the same two for every kanji at once, small, for the wall
//
// Usage: pnpm data:gallery. It runs in Chromium and needs Playwright, which is
// not a dependency of the site: `npm i -g playwright` or set NODE_PATH.

import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ANCIENT_CELL, ANCIENT_TILE, GALLERY, INK_BATCH, INK_COLS, TODAY_CELL, TODAY_TILE, inkFile, wallFile } from "../lib/gallery/kanji.ts";

const root = path.resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
function playwright() {
    try {
        return require("playwright");
    } catch {
        return require(path.join(execSync("npm root -g").toString().trim(), "playwright"));
    }
}

const forms = JSON.parse(fs.readFileSync(path.join(root, "lib/core/ancient-forms.json"), "utf8"));
const uri = (src) => {
    const file = path.join(root, "public", src);
    return `data:image/${file.endsWith("svg") ? "svg+xml" : "png"};base64,${fs.readFileSync(file).toString("base64")}`;
};
// Chinese editions share the recorded ancient layers. Only the modern ink changes.
const script = process.argv[2];
if (script && !["simplified", "traditional"].includes(script)) throw new Error("Expected simplified or traditional");
const entries = script && JSON.parse(fs.readFileSync(path.join(root, "lib/hanzi/entries.json"), "utf8"));
const glyphs = GALLERY.map(([char], i) => ({
    char: script ? entries[i][script === "simplified" ? 1 : 2] : char,
    ancient: (script ? [] : ["oracle", "bronze", "seal"]).map((stage) => {
        const file = forms.files[forms.chars[char]?.[stage]];
        if (!file?.src) throw new Error(`${char} has no ${stage} form`);
        return uri(file.src);
    }),
}));

// Everything below runs in the page.
function setup() {
    const FAR = 1e12;
    // Exact squared distance transform, one line at a time (Felzenszwalb & Huttenlocher).
    function line(f, d, v, z, n) {
        let k = 0;
        v[0] = 0;
        z[0] = -Infinity;
        z[1] = Infinity;
        for (let q = 1; q < n; q++) {
            let s;
            do {
                const r = v[k];
                s = (f[q] - f[r] + q * q - r * r) / (2 * (q - r));
            } while (s <= z[k] && --k > -1);
            k++;
            v[k] = q;
            z[k] = s;
            z[k + 1] = Infinity;
        }
        for (let q = 0, j = 0; q < n; q++) {
            while (z[j + 1] < q) j++;
            d[q] = (q - v[j]) ** 2 + f[v[j]];
        }
    }
    function distance(inside, n) {
        const g = new Float64Array(n * n);
        for (let i = 0; i < g.length; i++) g[i] = inside[i] ? FAR : 0;
        const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
        for (const [step, stride] of [[1, n], [n, 1]]) {
            for (let l = 0; l < n; l++) {
                for (let i = 0; i < n; i++) f[i] = g[l * step + i * stride];
                line(f, d, v, z, n);
                for (let i = 0; i < n; i++) g[l * step + i * stride] = d[i];
            }
        }
        return g;
    }
    // Packed with tanh: most of the 8 bits go to the glyph's edge. The shader undoes it.
    window.fields = (ctx, n, sizes) => {
        const px = ctx.getImageData(0, 0, n, n).data;
        const inside = new Uint8Array(n * n);
        for (let i = 0; i < inside.length; i++) inside[i] = px[i * 4 + 3] > 127 ? 1 : 0;
        const a = distance(inside, n), b = distance(inside.map((x) => 1 - x), n);
        return sizes.map((cell, small) => pack(a, b, n, cell, small ? 3 : 1));
    };
    function pack(a, b, n, cell, coarse) {
        const out = new Uint8Array(cell * cell), k = n / cell;
        for (let y = 0; y < cell; y++) {
            for (let x = 0; x < cell; x++) {
                let sum = 0, w = 0;
                const y1 = (y + 1) * k, x1 = (x + 1) * k;
                for (let j = Math.floor(y * k); j < y1; j++) {
                    const wy = Math.min(j + 1, y1) - Math.max(j, y * k);
                    for (let i = Math.floor(x * k); i < x1; i++) {
                        const wx = Math.min(i + 1, x1) - Math.max(i, x * k), p = j * n + i;
                        sum += wx * wy * Math.tanh(((Math.sqrt(a[p]) - Math.sqrt(b[p])) / (0.15 * n)) * 2.5);
                        w += wx * wy;
                    }
                }
                // Far from the edge only the flow between forms reads the value: coarser steps there halve the files.
                const v = (0.5 * sum) / w * 255, far = Math.abs(v), step = Math.max(coarse, far > 100 ? 8 : far > 70 ? 4 : far > 45 ? 2 : 1) * (coarse > 1 && far > 45 ? 2 : 1);
                out[y * cell + x] = Math.round(127.5 + Math.sign(v) * Math.min(127.5, Math.round(far / step) * step));
            }
        }
        return out;
    }
    // An ancient glyph, trimmed to its ink and centred: the long side fills 500 of 640 px.
    window.drawAncient = async (ctx, src) => {
        const im = new Image();
        im.src = src;
        await im.decode();
        const k = 1000 / Math.max(im.naturalWidth || 300, im.naturalHeight || 300);
        const w = Math.floor((im.naturalWidth || 300) * k), h = Math.floor((im.naturalHeight || 300) * k);
        const o = new OffscreenCanvas(w, h), y = o.getContext("2d");
        y.imageSmoothingQuality = "high";
        y.drawImage(im, 0, 0, w, h);
        const d = y.getImageData(0, 0, w, h).data;
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let j = 0; j < h; j++) {
            for (let i = 0; i < w; i++) {
                if (d[(j * w + i) * 4 + 3] <= 127) continue;
                x0 = Math.min(x0, i);
                x1 = Math.max(x1, i);
                y0 = Math.min(y0, j);
                y1 = Math.max(y1, j);
            }
        }
        const W = x1 - x0 + 1, H = y1 - y0 + 1, z = 500 / Math.max(W, H);
        ctx.clearRect(0, 0, 640, 640);
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(o, x0, y0, W, H, (640 - W * z) / 2, (640 - H * z) / 2, W * z, H * z);
    };
    window.drawToday = (ctx, char) => {
        const n = 1280;
        ctx.clearRect(0, 0, n, n);
        ctx.font = window.hanzi ? "400 1080px Gallery" : '600 1080px "Shippori Mincho B1"';
        ctx.textAlign = "center";
        const m = ctx.measureText("永");
        ctx.fillText(char, n / 2, n / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    };
    window.sheet = async (cells, cell, channels, cols = cells.length) => {
        const cv = new OffscreenCanvas(cell * cols, cell * Math.ceil(cells.length / cols)), x = cv.getContext("2d");
        cells.forEach((planes, c) => {
            const im = x.createImageData(cell, cell);
            for (let i = 0; i < cell * cell; i++) {
                for (let k = 0; k < 3; k++) im.data[i * 4 + k] = planes[channels === 1 ? 0 : k][i];
                im.data[i * 4 + 3] = 255;
            }
            x.putImageData(im, (c % cols) * cell, Math.floor(c / cols) * cell);
        });
        // Quality 1 is lossless in Chromium.
        const bytes = new Uint8Array(await (await cv.convertToBlob({ type: "image/webp", quality: 1 })).arrayBuffer());
        let s = "";
        for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
        return btoa(s);
    };
}

const browser = await playwright().chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const batches = Array.from({ length: Math.ceil(glyphs.length / INK_BATCH) }, (_, b) => b);
const outDir = path.dirname(path.join(root, "public", inkFile("today", 0, script)));
// Versioned sheets for other editions can share the parent directory.
for (const name of fs.existsSync(outDir) ? fs.readdirSync(outDir) : []) {
    if (/^(?:wall-(?:ancient|today)|(?:ancient|today)-\d+)\.webp$/.test(name)) fs.unlinkSync(path.join(outDir, name));
}
fs.mkdirSync(outDir, { recursive: true });

/** Small fields by gallery index: { ancient: [3 planes], today: [1 plane] }. */
const tiles = [];

async function worker(n) {
    const page = await browser.newPage();
    if (script) {
        const name = script === "simplified" ? "SC" : "TC";
        const face = fs.readFileSync(path.join(root, "public/hanzi", name + ".woff2")).toString("base64");
        await page.setContent(`<style>@font-face{font-family:Gallery;src:url(data:font/woff2;base64,${face})}</style>`);
    } else await page.setContent('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@600&display=block">', { waitUntil: "load" });
    await page.evaluate(setup);
    for (let b = batches.shift(); b !== undefined; b = batches.shift()) {
        const items = glyphs.slice(b * INK_BATCH, (b + 1) * INK_BATCH);
        const files = await page.evaluate(
            async ({ items, A, T, a: at, t: tt, batch, hanzi }) => {
                window.hanzi = hanzi;
                const faces = await document.fonts.load(hanzi ? "400 100px Gallery" : '600 100px "Shippori Mincho B1"', items.map((g) => g.char).join("") + "永");
                if (!faces.length) throw new Error("Gallery typeface did not load");
                const canvas = (n) => Object.assign(document.createElement("canvas"), { width: n, height: n }).getContext("2d", { willReadFrequently: true });
                const a = canvas(640), t = canvas(1280), ancient = [], today = [], tiles = [];
                for (const g of items) {
                    const planes = [], small = [];
                    for (const src of g.ancient) {
                        await window.drawAncient(a, src);
                        const [full, tile] = window.fields(a, 640, [A, at]);
                        planes.push(full);
                        small.push([...tile]);
                    }
                    ancient.push(planes);
                    window.drawToday(t, g.char);
                    const [full, tile] = window.fields(t, 1280, [T, tt]);
                    today.push([full]);
                    tiles.push({ ancient: small, today: [[...tile]] });
                }
                // The last file is padded to full width, so every file has the same size.
                while (ancient.length < batch) {
                    ancient.push([0, 1, 2].map(() => new Uint8Array(A * A)));
                    today.push([new Uint8Array(T * T)]);
                }
                return { tiles, ancient: hanzi ? null : await window.sheet(ancient, A, 3), today: await window.sheet(today, T, 1) };
            },
            { items, A: ANCIENT_CELL, T: TODAY_CELL, a: ANCIENT_TILE, t: TODAY_TILE, batch: INK_BATCH, hanzi: !!script },
        );
        for (const kind of script ? ["today"] : ["ancient", "today"]) fs.writeFileSync(path.join(root, "public", inkFile(kind, b, script)), Buffer.from(files[kind], "base64"));
        files.tiles.forEach((tile, i) => (tiles[b * INK_BATCH + i] = tile));
    }
    if (n) return;
    // The first worker stays to compose the wall sheets once every tile is in.
    while (Object.keys(tiles).length < glyphs.length) await new Promise((r) => setTimeout(r, 50));
    for (const [kind, cell, channels] of [["ancient", ANCIENT_TILE, 3], ["today", TODAY_TILE, 1]]) {
        if (script && kind === "ancient") continue;
        const sheet = await page.evaluate(({ cells, cell, channels, cols }) => window.sheet(cells, cell, channels, cols), { cells: tiles.map((t) => t[kind]), cell, channels, cols: INK_COLS });
        fs.writeFileSync(path.join(root, "public", wallFile(kind, script)), Buffer.from(sheet, "base64"));
    }
}
await Promise.all([0, 1, 2, 3].map(worker));
await browser.close();

const sizes = fs.readdirSync(outDir).map((f) => fs.statSync(path.join(outDir, f)).size);
console.log(`${glyphs.length} kanji, ${sizes.length} files, ${Math.round(sizes.reduce((a, b) => a + b, 0) / 1024)} KB, largest ${Math.round(Math.max(...sizes) / 1024)} KB`);
