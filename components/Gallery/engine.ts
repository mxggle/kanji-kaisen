// Runs the gallery: what is where, what moves, and every way to steer it
// (wheel, drag, swipe, keys, buttons). React renders the markup once
// (Gallery.tsx) and never touches it again; this owns it until destroy().

import { entryPath, home } from "@/lib/hanzi";
import { peekHeader } from "@/components/Layout/useTuckedHeader";
import { prefersReducedMotion } from "@/components/Motion/tokens";
import { learnPath } from "./learn-path";
import { createInk, type Glyph } from "./ink";
import { arrangeWall, groupCount, mod, nearest, type Wall, type WallGroup } from "./layout";
import type { Age, GalleryData, WallSort } from "./types";

const TODAY: Age = 3;
const STAGES = [
    { jp: "甲骨文", name: "Oracle bone" },
    { jp: "金文", name: "Cast in bronze" },
    { jp: "篆書", name: "Small seal script" },
    { jp: "楷書", name: "Today’s form" },
] as const;

/** The glyph's cell has a margin, so it is drawn larger than the space it fills. */
const CELL_MARGIN = 1.2;
/** Seconds each age rests, and takes to flow into the next. */
const HOLD = 0.62;
const FLOW = 0.85;
/** The wall flows from oracle bone to today once per visit. */
let toldOnWall = false;
// One navigation only. Edition changes preserve the subject and age without
// serialising animation state into React, history or a user's study records.
let transfer: { path: string; index: number; age: number; one: boolean; dx: number; dy: number } | undefined;
/** Remembers that the wall's labels are on. */
const LABELS_KEY = "kanji-gallery-labels";
/** Moving up the wall this far (px) brings the site header down. */
const CLIMB = 220;
/** The wall's focal point sits above the footer. */
const FOOT = 60;

interface Item extends Omit<Glyph, "opacity"> {
    link: HTMLElement;
    /** Fills a cell left over on the wall with a kanji that has its own place elsewhere. */
    repeat: boolean;
    /** Place on the wall now, and where it is going (world px). */
    wx: number;
    wy: number;
    toX: number;
    toY: number;
    /** Centre of its cell on screen. */
    sx: number;
    sy: number;
    /** The age it settles at (one view). */
    toAge: Age;
    /** Seconds before it starts soaking in. */
    wait: number;
    /** Direction it leaves in (one view). */
    out: number;
    /** 1 → 0 while the big glyph shrinks into its place on the wall. */
    landing: number;
    from: { x: number; y: number; size: number };
}

export interface GalleryOptions {
    onLink(href: string): void;
    onPrefetch(href: string): void;
    onEvent(name: "gallery_tile_opened" | "gallery_kanji_opened" | "gallery_labels_changed", detail: Record<string, string>): void;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);


export function startGallery(root: HTMLElement, { kanji, themes, script }: GalleryData, options: GalleryOptions): () => void {
    const hrefOf = (char: string) => entryPath(char, script);
    const labelsKey = script ? "kk:hanzi:labels" : LABELS_KEY;
    const part = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-g="${name}"]`)!;
    const html = document.documentElement;
    const abort = new AbortController();
    const { signal } = abort;
    const calm = prefersReducedMotion;
    const COUNT = kanji.length;

    const canvas = part<HTMLCanvasElement>("canvas");
    const slot = part("slot");
    const wallLayer = part("wall");
    const ages = part("ages");
    const jump = part("jump");
    const dot = part("dot");
    const sides = [part("left"), part("right")];
    const ageButtons = [...ages.querySelectorAll<HTMLButtonElement>("button")];
    const labelSwitch = part("labels");
    const sortButtons = [...part("sort").querySelectorAll<HTMLButtonElement>("button")];

    let W = 0, H = 0, dpr = 1, bounds = root.getBoundingClientRect();
    // The big glyph's square, measured from the layout (gallery.module.css sizes it).
    let size = 0, cx = 0, cy = 0;
    let current = 0;
    let onWall = true;
    let sort: WallSort = "theme";
    let labels = false;
    try {
        labels = window.localStorage.getItem(labelsKey) === "on";
    } catch {
        // Storage is blocked: the switch works for this visit.
    }
    let climbed = 0;
    let wall: Wall = { cols: 1, rows: 1, groups: [], cells: [], repeats: [] };
    let cellW = 1, cellH = 1;
    let headings: { el: HTMLElement; x: number; y: number }[] = [];
    let wallAge: Age = TODAY;
    let hover = -1;
    let play: { at: number } | null = null;
    const pan = { x: 0, y: 0, toX: 0, toY: 0, vx: 0, vy: 0, held: false, flying: false };
    let nudge = 0; // how far a drag has pulled the big glyph
    let drag: { id: number; x: number; y: number; lastX: number; lastY: number; at: number } | null = null;
    let moved = false;
    let scrub: { x: number; free: boolean } | null = null;
    let raf = 0, last = 0;
    let dead = false;
    let started = false;
    const timers = { swap: 0, hash: 0 };

    const links = [...wallLayer.querySelectorAll<HTMLElement>("a")];
    const newItem = (i: number, link: HTMLElement, repeat = false): Item => ({
        i, link, repeat, x: 0, y: 0, size: 100, age: TODAY, soak: 0, wx: 0, wy: 0, toX: 0, toY: 0, sx: 0, sy: 0,
        toAge: TODAY, wait: 0, out: 0, landing: 0, from: { x: 0, y: 0, size: 0 },
    });
    // The gallery in order, then the repeats of the current wall.
    const items: Item[] = links.map((link, i) => newItem(i, link));

    const ink = createInk(canvas, COUNT, (loaded) => {
        for (const o of items) if (loaded.includes(o.i)) o.link.toggleAttribute("data-plain", ink!.failed(o.i));
        syncInk();
        // Without its ink a kanji is plain text, which only has today's form.
        if (play && ink!.failed(current)) {
            playAges(0);
            captionAge(TODAY);
        }
        wake();
    }, script);

    // ------------------------------------------------------------- drawing

    let inkColor: [number, number, number] = [1, 1, 1];
    function readSkin() {
        const hex = getComputedStyle(root).getPropertyValue("--ink").trim();
        const n = parseInt(hex.slice(1), 16);
        if (/^#[0-9a-f]{6}$/i.test(hex)) inkColor = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
        draw();
    }

    /** Whether the canvas or the plain text glyph shows the current kanji. */
    function syncInk() {
        if (!ink || ink.failed(current)) root.dataset.ink = "off";
        else if (ink.ready(current)) root.dataset.ink = "on";
        else if (root.dataset.ink === "off") root.dataset.ink = "on";
    }

    function draw() {
        if (!ink || dead) return;
        const glyphs: Glyph[] = [];
        for (const o of items) if (o !== items[current]) glyphs.push({ ...o, opacity: onWall ? 1 : Math.min(1, o.soak * 2) });
        const c = items[current];
        glyphs.push({ ...c, x: c.x + nudge * 0.5, soak: c.soak * (1 - Math.min(0.5, Math.abs(nudge) / 500)), opacity: 1 });
        const now = onWall ? wallAge : c.age;
        if (!onWall) {
            const r = ages.getBoundingClientRect();
            for (let age = 0; age <= TODAY; age++) {
                const near = Math.max(0, 1 - Math.abs(now - age));
                glyphs.push({ i: current, x: r.left - bounds.left + (r.width * (age + 0.5)) / 4, y: r.top - bounds.top + 29, size: 60, age, soak: 1, opacity: 0.34 + 0.66 * near });
            }
        }
        dot.style.left = `${(now / TODAY) * 100}%`;
        ink.draw(glyphs, W, H, dpr, inkColor);
    }

    // -------------------------------------------------------------- layout

    const place = (cell: number) => ({ x: ((cell % wall.cols) + 0.5) * cellW, y: (Math.floor(cell / wall.cols) + 0.5) * cellH });

    function arrange() {
        cellW = clamp(W / 8.4, 98, 172);
        cellH = cellW * (labels ? 1.18 : 1.06);
        wall = arrangeWall(kanji, sort, themes.map((t) => t.name), Math.ceil(W / cellW) + 2, Math.ceil(H / cellH) + 2, labels);
        root.style.setProperty("--cell-w", `${cellW}px`);
        root.style.setProperty("--cell-h", `${cellH}px`);
        for (const o of items.splice(COUNT)) o.link.remove();
        for (const o of items) {
            const p = place(wall.cells[o.i]);
            o.toX = p.x;
            o.toY = p.y;
        }
        for (const { cell, item } of wall.repeats) {
            const link = links[item].cloneNode(true) as HTMLElement;
            link.tabIndex = -1;
            link.ariaHidden = "true";
            wallLayer.append(link);
            const { x, y } = place(cell), o = newItem(item, link, true);
            items.push(Object.assign(o, { toX: x, toY: y, wx: x, wy: y, age: wallAge }));
            wire(o);
        }
        headings.forEach((h) => h.el.remove());
        headings = (labels ? wall.groups : []).map((group) => {
            const el = document.createElement("div");
            el.dataset.heading = "";
            tint(el, group);
            const name = document.createElement("b"), note = document.createElement("span");
            name.textContent = group.name;
            note.textContent = groupCount(group.items.length, script);
            el.append(name, note);
            wallLayer.append(el);
            return { el, ...place(group.cell) };
        });
        jump.replaceChildren(
            ...wall.groups.map((group) => {
                const button = document.createElement("button");
                button.type = "button";
                tint(button, group);
                if (sort === "theme") button.append(document.createElement("i"));
                button.append(group.name);
                button.addEventListener("click", () => {
                    const target = items[group.items[W < 700 ? 0 : Math.min(1, group.items.length - 1)]];
                    flyTo(target.toX, target.toY);
                });
                return button;
            }),
        );
    }
    /** The kanji itself, moved to where its repeat stands. */
    function own(o: Item): Item {
        if (!o.repeat) return o;
        const it = items[o.i];
        for (const key of ["x", "y", "size", "soak", "age", "wx", "wy", "toX", "toY", "sx", "sy"] as const) [it[key], o[key]] = [o[key], it[key]];
        return it;
    }

    /** Lays the wall out anew around the kanji in the middle; each takes the short way to its new place. */
    function rearrange() {
        const still = own(middle());
        arrange();
        pan.x = still.sx - still.toX;
        pan.y = still.sy - still.toY;
        pan.vx = pan.vy = 0;
        pan.flying = false;
        for (const o of items) {
            if (o.repeat) continue; // new: soaks in where it stands
            o.wx = o.toX - nearest(o.sx - pan.x, o.toX, wall.cols * cellW);
            o.wy = o.toY - nearest(o.sy - pan.y, o.toY, wall.rows * cellH);
        }
        wake();
    }
    function tint(el: HTMLElement, group: WallGroup) {
        el.style.setProperty("--tc", sort === "theme" ? themes[group.id].color : "var(--ink)");
    }

    function measure() {
        bounds = root.getBoundingClientRect();
        W = bounds.width;
        H = bounds.height;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        const r = slot.getBoundingClientRect();
        size = r.width * CELL_MARGIN;
        cx = r.left - bounds.left + r.width / 2;
        cy = r.top - bounds.top + r.height / 2;
        const kept = started && onWall ? own(middle()) : null;
        arrange();
        for (const o of items) {
            o.wx = o.toX;
            o.wy = o.toY;
            if (kept && o.repeat) o.soak = 1;
        }
        if (kept) centre(kept);
        // Setting the canvas size cleared it: draw before the browser paints.
        draw();
        wake();
    }

    const wrapX = (x: number) => mod(x + pan.x + cellW, wall.cols * cellW) - cellW;
    const wrapY = (y: number) => mod(y + pan.y + cellH, wall.rows * cellH) - cellH;
    const middle = () => items.reduce((a, b) => (fromMiddle(b.sx, b.sy) < fromMiddle(a.sx, a.sy) ? b : a));
    const fromMiddle = (x: number, y: number) => (x - W / 2) ** 2 + (y - (H - FOOT) / 2) ** 2;

    /** The site header is tucked away here: going up the wall for a while brings it back, going down sends it off. */
    function climb(dx: number, dy: number) {
        if (dy > 2 * Math.abs(dx)) climbed += dy;
        else if (Math.abs(dx) + Math.abs(dy) > 2) climbed = 0;
        if (dy < -2) peekHeader(false);
        if (climbed < CLIMB) return;
        climbed = 0;
        peekHeader(true);
    }

    /** Glides to a place on the wall, by its nearest copy. */
    function flyTo(x: number, y: number) {
        pan.toX = pan.x + nearest(x + pan.x, W / 2, wall.cols * cellW);
        pan.toY = pan.y + nearest(y + pan.y, (H - FOOT) / 2, wall.rows * cellH);
        pan.vx = pan.vy = 0;
        pan.flying = true;
        wake();
    }

    // -------------------------------------------------------------- motion

    function wake() {
        if (raf || dead) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
    }

    function frame(now: number) {
        raf = 0;
        if (!started) return; // the site intro still covers the page
        const dt = clamp((now - last) / 1000, 0, 0.05);
        last = now;
        const still = calm();
        let busy = false;
        /** One step of `v` towards `to`, at `speed`. */
        const ease = (v: number, to: number, speed: number, near: number) => {
            if (Math.abs(to - v) < near || still) return to;
            busy = true;
            return v + (to - v) * (1 - Math.exp(-dt * speed));
        };

        const c = items[current];
        if (play && !ink?.ready(current)) play.at = Math.max(play.at, now + 300);
        else if (play) {
            busy = true;
            const t = (now - play.at) / 1000;
            if (t >= 0) {
                const step = Math.floor(t / (HOLD + FLOW));
                const age = Math.min(TODAY, step + smooth(clamp((t - step * (HOLD + FLOW) - HOLD) / FLOW, 0, 1)));
                if (onWall) wallAge = age;
                else c.age = c.toAge = age;
                if (age >= TODAY) play = null;
                toldOnWall ||= onWall;
                captionAge(age);
            }
        }

        if (pan.flying) {
            pan.x = ease(pan.x, pan.toX, 5, 0.3);
            pan.y = ease(pan.y, pan.toY, 5, 0.3);
            pan.flying = pan.x !== pan.toX || pan.y !== pan.toY;
        } else if (!pan.held && Math.abs(pan.vx) + Math.abs(pan.vy) > 4 && !still) {
            pan.x += pan.vx * dt;
            pan.y += pan.vy * dt;
            const slow = Math.exp(-dt * 3.2);
            pan.vx *= slow;
            pan.vy *= slow;
            busy = true;
        }
        if (!drag && nudge) nudge = ease(nudge, 0, 12, 0.4);

        if (onWall) {
            const tile = cellW * 0.78, lift = labels ? 9 : 0;
            for (const o of items) {
                o.wx = ease(o.wx, o.toX, 5.5, 0.3);
                o.wy = ease(o.wy, o.toY, 5.5, 0.3);
                o.sx = wrapX(o.wx);
                o.sy = wrapY(o.wy);
                o.landing = still ? 0 : Math.max(0, o.landing - dt * 1.5);
                if (o.landing) busy = true;
                const e = smooth(o.landing);
                o.x = o.sx + (o.from.x - o.sx) * e;
                o.y = o.sy - lift + (o.from.y - o.sy + lift) * e;
                o.size = tile + (o.from.size - tile) * e;
                o.link.style.transform = `translate(${o.sx - cellW / 2}px,${o.sy - cellH / 2}px)`;
                // Without the small sheet, the full-size files of what is on screen do.
                if (ink?.sheetFailed() && o.sx < W + cellW && o.sy < H + cellH) ink.need(o.i);
                if (!ink?.ready(o.i)) continue;
                if (o.wait > 0 && !still) {
                    o.wait -= dt;
                    busy = true;
                } else o.soak = ease(o.soak, 1, 5, 0.004);
                // Under the pointer a kanji shows its other end: the oldest form, or today's.
                const age = o.i === hover ? (wallAge > 1.5 ? 0 : TODAY) : wallAge;
                o.age = ease(o.age, age, scrub?.free && o.i !== hover ? 16 : 4.2, 0.004);
            }
            for (const h of headings) h.el.style.transform = `translate(${wrapX(h.x) - cellW / 2}px,${wrapY(h.y) - cellH / 2}px)`;
            const at = middle().i;
            wall.groups.forEach((g, j) => jump.children[j].setAttribute("aria-current", String(g.items.includes(at))));
        } else {
            for (const o of items) {
                if (o === c) {
                    const speed = o.landing ? 5.2 : 7;
                    o.x = ease(o.x, cx, speed, 0.3);
                    o.y = ease(o.y, cy, speed, 0.3);
                    o.size = ease(o.size, size, speed, 0.3);
                    if (!ink?.ready(current)) continue;
                    if (o.wait > 0 && !still) {
                        o.wait -= dt;
                        busy = true;
                    } else o.soak = ease(o.soak, 1, 3.6, 0.004);
                    if (!play) o.age = ease(o.age, o.toAge, scrub?.free ? 18 : 5, 0.004);
                } else if (o.soak) {
                    o.soak = ease(o.soak, 0, o.out ? 5.5 : 9, 0.01);
                    if (o.out) o.x = ease(o.x, cx - o.out * 70, 3, 0.5);
                }
            }
        }
        draw();
        raf = busy ? requestAnimationFrame(frame) : 0;
    }

    // --------------------------------------------------------------- words

    let shown = "";
    function captionAge(age: Age) {
        const a = Math.round(age), k = kanji[current];
        if (shown === `${current}/${a}`) return;
        shown = `${current}/${a}`;
        const stage = STAGES[a], form = k.forms[a];
        part("stage-jp").textContent = script === "simplified" ? stage.jp.replace("書", "书") : stage.jp;
        part("stage").textContent = stage.name;
        part("when").textContent = form?.when ?? "Brush and print";
        const link = part<HTMLAnchorElement>("source-link");
        part("source").hidden = !form;
        part("source-char").textContent = form?.char ?? "";
        part("source-ref").textContent = form?.ref ?? "";
        if (form) {
            link.href = form.href;
            link.setAttribute("aria-label", `${stage.name} source · listed under ${form.char} (opens in a new tab)`);
        } else {
            link.removeAttribute("href");
            link.removeAttribute("aria-label");
        }
        ageButtons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === a)));
    }
    function caption() {
        const k = kanji[current];
        part("meaning").textContent = k.meaning;
        part("readings").textContent = k.readings.join("　");
        part("facts").textContent = `${k.strokes} ${k.strokes === 1 ? "stroke" : "strokes"}, ${script ? "Mandarin" : "JLPT " + k.jlpt}, ${themes[k.theme].name}`;
        part("origin").textContent = k.origin;
        part("open-char").textContent = k.char;
        part("open").setAttribute("href", learnPath(k.char, script));
        root.querySelector('[data-g="details"]')?.setAttribute("href", hrefOf(k.char));
        part("count").textContent = `${current + 1} of ${COUNT}`;
        part("plain").textContent = k.char;
        root.style.setProperty("--tc", themes[k.theme].color);
        shown = "";
        captionAge(play ? 0 : items[current].toAge);
        if (!onWall) options.onPrefetch(hrefOf(k.char));
    }
    function swapCaption() {
        clearTimeout(timers.swap);
        if (calm()) return caption();
        sides.forEach((s) => s.toggleAttribute("data-swap", true));
        timers.swap = window.setTimeout(() => {
            caption();
            sides.forEach((s) => s.toggleAttribute("data-swap", false));
        }, 170);
    }

    /**
     * The wall is the bare address and a kanji adds its own (/#山). Opened from
     * the wall it is a step in the history, so Back leads to the wall; moving
     * on from there only renames that step.
     */
    const address = () => `${window.location.pathname}${window.location.search}${onWall ? "" : `#${encodeURIComponent(kanji[current].char)}`}`;
    const fromWall = () => !!(window.history.state as { fromWall?: boolean } | null)?.fromWall;
    function renameStep() {
        clearTimeout(timers.hash);
        timers.hash = window.setTimeout(() => window.history.replaceState({ fromWall: fromWall() }, "", address()), 250);
    }

    // -------------------------------------------------------- moving about

    /** Plays the current kanji, or the whole wall, from oracle bone to today. */
    function playAges(delay: number) {
        const c = items[current];
        const age = calm() || !ink || ink.failed(current) ? TODAY : 0;
        play = age === TODAY ? null : { at: performance.now() + delay };
        if (onWall) wallAge = age;
        else c.age = c.toAge = age;
        wake();
    }

    function needAround() {
        ink?.need(current);
        ink?.need(mod(current + 3, COUNT));
        ink?.need(mod(current - 1, COUNT));
    }

    function step(d: number) {
        if (onWall) return;
        const leaving = items[current];
        leaving.out = d;
        leaving.x += nudge * 0.5;
        nudge = 0;
        current = mod(current + d, COUNT);
        root.dataset.index = String(current);
        Object.assign(items[current], { out: 0, landing: 0, soak: 0, x: cx + d * 70, y: cy, size, wait: 0.16 });
        root.toggleAttribute("data-used", true);
        syncInk();
        needAround();
        playAges(520);
        swapCaption();
        renameStep();
    }

    /** Opens one kanji: its tile grows, or with `fresh` (a link straight to it) it soaks in. */
    function showOne(i: number, fresh = false) {
        const wasOnWall = onWall && !fresh;
        current = i;
        hover = -1;
        onWall = false;
        for (const o of items) o.out = 0;
        if (wasOnWall) Object.assign(items[i], { landing: 1, wait: 0 });
        else Object.assign(items[i], { landing: 0, wait: 0, soak: 0, x: cx, y: cy, size });
        peekHeader(false);
        syncView();
        syncInk();
        needAround();
        playAges(wasOnWall ? 900 : 700);
        clearTimeout(timers.swap);
        sides.forEach((s) => s.toggleAttribute("data-swap", false));
        caption();
    }
    /** A person opened it (not the address). */
    function openTile(i: number) {
        showOne(i);
        window.history.pushState({ fromWall: true }, "", address());
        options.onEvent("gallery_tile_opened", { kanji: kanji[i].char });
    }

    function centre(o: Item) {
        pan.x = W / 2 - o.toX;
        pan.y = (H - FOOT) / 2 - o.toY;
    }

    function showWall(fresh = false) {
        play = null;
        wallAge = TODAY;
        onWall = true;
        hover = -1;
        clearTimeout(timers.hash);
        const c = items[current];
        // The wall stays where it was left, unless the kanji has moved out of sight.
        const x = wrapX(c.toX), y = wrapY(c.toY);
        if (fresh || x < cellW / 2 || y < cellH || x > W - cellW / 2 || y > H - FOOT - cellH) centre(c);
        pan.vx = pan.vy = 0;
        pan.flying = false;
        for (const o of items) {
            o.wx = o.toX;
            o.wy = o.toY;
            if (o === c && !fresh) continue;
            o.soak = 0;
            o.wait = 0.12 + Math.sqrt(fromMiddle(wrapX(o.wx), wrapY(o.wy))) / 2400;
        }
        if (!fresh) Object.assign(c, { landing: 1, from: { x: c.x, y: c.y, size: c.size } });
        if (fresh && !toldOnWall) playAges(900);
        for (const o of items) if (o !== c || fresh) o.age = wallAge;
        syncView();
        captionAge(wallAge);
        wake();
    }
    function leaveOne() {
        if (onWall) return;
        const back = fromWall();
        showWall();
        if (back) window.history.back();
        else window.history.replaceState(null, "", address());
    }

    function syncView() {
        root.dataset.view = onWall ? "wall" : "one";
        root.dataset.index = String(current);
    }

    function setAge(age: Age) {
        const a = clamp(age, 0, TODAY);
        if (onWall) wallAge = a;
        else {
            play = null;
            items[current].toAge = a;
        }
        captionAge(a);
        wake();
    }

    function route(fresh = false) {
        let target = "";
        try {
            target = decodeURIComponent(window.location.hash.slice(1));
        } catch {
            // A broken escape in the address: stay where we are.
        }
        const i = kanji.findIndex((k) => k.char === target);
        if (i < 0) {
            if (fresh || !onWall) showWall(fresh);
        } else if (fresh || onWall || i !== current) showOne(i, fresh);
    }

    // ------------------------------------------------------------ controls

    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) =>
        el.addEventListener(type, fn, { ...opts, signal });

    on(part("prev"), "click", () => step(-1));
    on(part("next"), "click", () => step(1));
    on(part("view-wall"), "click", leaveOne);
    // The logo leads home: here, that is the wall.
    document.addEventListener("click", (e) => !onWall && (e.target as Element).closest?.(`a[href="${home(script)}"]`) && showWall(), { signal });
    for (const link of root.querySelectorAll<HTMLAnchorElement>('[data-g="open"], [data-g="details"]')) {
        on(link, "click", (e) => {
            if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            options.onEvent("gallery_kanji_opened", { kanji: kanji[current].char });
            options.onLink(link.getAttribute("href")!);
        });
    }
    sortButtons.forEach((button) =>
        on(button, "click", () => {
            const next = button.dataset.sort as WallSort;
            if (next === sort) return;
            sort = next;
            sortButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
            rearrange();
        }),
    );
    on(labelSwitch, "click", () => {
        labels = !labels;
        try {
            window.localStorage.setItem(labelsKey, labels ? "on" : "off");
        } catch {
            // As above.
        }
        syncLabels();
        rearrange();
        options.onEvent("gallery_labels_changed", { labels: labels ? "on" : "off" });
    });
    function syncLabels() {
        root.toggleAttribute("data-labels", labels);
        labelSwitch.setAttribute("aria-checked", String(labels));
    }

    function wire(o: Item) {
        const { i } = o;
        on(o.link, "click", (e) => {
            // Ctrl- or middle-click still opens the kanji page in a new tab.
            if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            if (moved && e.detail !== 0) return;
            own(o);
            openTile(i);
        });
        // A head start on the full-size ink, before the press turns into a click.
        on(o.link, "pointerdown", (e) => void (e.button || ink?.need(i)));
        on(o.link, "pointerenter", (e) => {
            if (e.pointerType !== "mouse" || drag) return;
            hover = i;
            wake();
        });
        on(o.link, "pointerleave", () => {
            if (hover !== i) return;
            hover = -1;
            wake();
        });
        on(o.link, "focus", () => {
            if (!o.link.matches(":focus-visible")) return;
            wallLayer.scrollTop = wallLayer.scrollLeft = 0;
            flyTo(o.toX, o.toY);
        });
    }
    items.forEach(wire);

    // The timeline: press an age, or drag between them.
    const ageAt = (x: number) => {
        const r = ages.getBoundingClientRect();
        return clamp(((x - r.left) / r.width) * 4 - 0.5, 0, TODAY);
    };
    ageButtons.forEach((b, i) => on(b, "click", (e) => e.detail === 0 && setAge(i))); // keyboard; pointers are handled below
    on(ages, "pointerdown", (e) => {
        if (e.button) return;
        ages.setPointerCapture(e.pointerId);
        scrub = { x: e.clientX, free: false };
        setAge(Math.round(ageAt(e.clientX)));
    });
    on(ages, "pointermove", (e) => {
        if (!scrub) return;
        if (Math.abs(e.clientX - scrub.x) > 5) scrub.free = true;
        if (scrub.free) setAge(ageAt(e.clientX));
    });
    for (const type of ["pointerup", "pointercancel"] as const) {
        on(ages, type, () => {
            const free = scrub?.free;
            scrub = null;
            if (free) setAge(Math.round(onWall ? wallAge : items[current].toAge));
        });
    }
    // A pointer press on the small controls leaves no focus ring for the next key press to show.
    for (const el of [ages, jump, labelSwitch, part("sort"), part("step")]) on(el, "mousedown", (e) => e.preventDefault());

    // Drag: pulls the wall, or turns to the next kanji.
    on(root, "pointerdown", (e) => {
        if (e.button || drag) return;
        const target = e.target as Element;
        if (target.closest("button, dialog, a, [data-g='ages']") && !wallLayer.contains(target)) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, at: e.timeStamp };
        moved = false;
        pan.flying = false;
        pan.vx = pan.vy = 0;
        pan.held = onWall;
        root.toggleAttribute("data-drag", true);
    });
    window.addEventListener(
        "pointermove",
        (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
            moved = true;
            root.toggleAttribute("data-used", true);
            hover = -1;
            const dx = e.clientX - drag.lastX, dy = e.clientY - drag.lastY, dt = Math.max(0.008, (e.timeStamp - drag.at) / 1000);
            Object.assign(drag, { lastX: e.clientX, lastY: e.clientY, at: e.timeStamp });
            if (onWall) {
                pan.x += dx;
                pan.y += dy;
                climb(dx, dy);
                pan.vx = pan.vx * 0.6 + (dx / dt) * 0.4;
                pan.vy = pan.vy * 0.6 + (dy / dt) * 0.4;
            } else nudge = e.clientX - drag.x;
            wake();
        },
        { signal },
    );
    const drop = (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (e.timeStamp - drag.at > 90) pan.vx = pan.vy = 0; // held still before letting go
        drag = null;
        pan.held = false;
        root.toggleAttribute("data-drag", false);
        if (!onWall && e.type === "pointerup") {
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
            else if (Math.abs(dy) > 55) step(dy < 0 ? 1 : -1);
            else if (!moved && Math.hypot(e.clientX - bounds.left - cx, e.clientY - bounds.top - cy) < size * 0.46) playAges(0);
        }
        wake();
    };
    window.addEventListener("pointerup", drop, { signal });
    window.addEventListener("pointercancel", drop, { signal });

    // Wheel: one turn of the wheel, or one flick of a trackpad, is one kanji.
    const wheel = { sum: 0, last: 0, stepped: 0 };
    on(
        root,
        "wheel",
        (e) => {
            if (e.ctrlKey || dialogOpen()) return;
            e.preventDefault();
            const unit = e.deltaMode === 1 ? 16 : 1, dx = e.deltaX * unit, dy = e.deltaY * unit;
            if (onWall) {
                pan.flying = false;
                pan.vx = pan.vy = 0;
                const sideways = e.shiftKey && !dx;
                pan.x -= sideways ? dy : dx;
                pan.y -= sideways ? 0 : dy;
                if (!sideways) climb(-dx, -dy);
                hover = -1;
                wake();
                return;
            }
            const now = performance.now(), d = Math.abs(dy) > Math.abs(dx) ? dy : dx;
            if (now - wheel.last > 180) {
                wheel.sum = 0;
                if (now - wheel.stepped > 260) wheel.stepped = 0;
            }
            wheel.last = now;
            // The tail of a flick (small deltas after a step) doesn't count.
            if (wheel.stepped && (now - wheel.stepped < 620 || Math.abs(d) < 30)) return;
            wheel.stepped = 0;
            wheel.sum += d;
            if (Math.abs(wheel.sum) > 48) {
                step(wheel.sum > 0 ? 1 : -1);
                wheel.sum = 0;
                wheel.stepped = now;
            }
        },
        { passive: false },
    );

    const dialogOpen = () => !!document.querySelector("dialog[open], [aria-modal='true']");
    const ARROWS: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    window.addEventListener(
        "keydown",
        (e) => {
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || dialogOpen()) return;
            if ((e.target as Element | null)?.closest?.("input, textarea, select, [contenteditable='true'], [role='listbox']")) return;
            if (e.key === "Escape") return leaveOne();
            if (e.key >= "1" && e.key <= "4" && e.key.length === 1) return setAge(Number(e.key) - 1);
            const arrow = ARROWS[e.key];
            if (!arrow) return;
            e.preventDefault();
            if (!onWall) return step(arrow[0] + arrow[1]);
            if (!pan.flying) Object.assign(pan, { toX: pan.x, toY: pan.y });
            pan.toX -= arrow[0] * cellW * 2;
            pan.toY -= arrow[1] * cellH * 2;
            pan.vx = pan.vy = 0;
            pan.flying = true;
            wake();
        },
        { signal },
    );

    window.addEventListener("kk:edition", (event) => {
        const path = (event as CustomEvent<string>).detail.split("#")[0];
        const item = onWall ? middle() : items[current];
        // Keep a deliberately selected stage. During autoplay, land on the
        // new modern form rather than freezing a half-interpolated glyph.
        const age = play || !ink ? TODAY : onWall ? wallAge : item.toAge;
        transfer = { path, index: item.i, one: !onWall, age,
            dx: onWall ? item.sx - W / 2 : 0, dy: onWall ? item.sy - (H - FOOT) / 2 : 0 };
    }, { signal });
    window.addEventListener("hashchange", () => started && route(), { signal });
    window.addEventListener("online", () => ink?.retry(), { signal });
    canvas.addEventListener("webglcontextlost", () => (root.dataset.ink = "off"), { signal });
    const resized = new ResizeObserver(() => measure());
    // The skin changes the ink; the site intro holds the wall back until its paper lifts.
    const intro = () => html.dataset.intro === "play";
    const watched = new MutationObserver(() => {
        readSkin();
        if (!intro()) begin();
    });

    function begin() {
        if (started) return;
        started = true;
        root.dataset.ready = "";
        const saved = transfer;
        transfer = undefined;
        if (saved && saved.path === location.pathname) {
            if (saved.one) showOne(saved.index, true);
            else {
                current = saved.index;
                showWall(true);
                pan.x += saved.dx;
                pan.y += saved.dy;
            }
            play = null;
            setAge(saved.age);
            if (saved.one) items[current].age = saved.age;
            else for (const item of items) item.age = saved.age;
        } else route(true);
    }

    // --------------------------------------------------------------- begin

    if (!ink) root.dataset.gl = "off";
    syncLabels();
    measure();
    syncView();
    caption();
    syncInk();
    resized.observe(root);
    watched.observe(html, { attributeFilter: ["data-skin", "data-intro"] });
    readSkin();
    if (!intro()) begin();

    return () => {
        dead = true;
        abort.abort();
        resized.disconnect();
        watched.disconnect();
        cancelAnimationFrame(raf);
        clearTimeout(timers.swap);
        clearTimeout(timers.hash);
        headings.forEach((h) => h.el.remove());
        items.splice(COUNT).forEach((o) => o.link.remove());
        jump.replaceChildren();
        ink?.destroy();
    };
}
