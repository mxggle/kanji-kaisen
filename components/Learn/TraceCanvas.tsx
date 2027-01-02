"use client";

import type { StrokeRecognizer } from "kanji-recognizer";
import { useEffect, useRef, type PointerEvent } from "react";

type Point = { x: number; y: number };

/** One recognizer for the page: each one leaves a measuring path in the document. */
let recognizer: Promise<StrokeRecognizer> | null = null;
const loadRecognizer = () =>
    (recognizer ??= import("kanji-recognizer").then((m) => new m.StrokeRecognizer()).catch((error) => {
        recognizer = null; // a failed download can be tried again
        throw error;
    }));

interface TraceCanvasProps {
    /** The stroke to follow (KanjiVG path). */
    d: string;
    /** Class of the svg, so its strokes line up with the guide under it. */
    svgClassName: string;
    onResult: (ok: boolean) => void;
}

/**
 * Tracing over the guide: the finger's line shows while it is drawn, then the
 * stroke is checked against the one being shown. Takes the whole stage, so a
 * stroke may start a little outside the kanji. Draws straight to the DOM: a
 * render per pointer move would lag behind the finger.
 */
export function TraceCanvas({ d, svgClassName, onResult }: TraceCanvasProps) {
    const svg = useRef<SVGSVGElement>(null);
    const line = useRef<SVGPolylineElement>(null);
    const points = useRef<Point[]>([]);
    const pointer = useRef<number | null>(null);

    // False once this stroke is no longer the one being traced (LearnStage mounts a canvas per stroke).
    const active = useRef(false);

    useEffect(() => {
        active.current = true;
        loadRecognizer().catch(() => {});
        return () => {
            active.current = false;
        };
    }, []);

    const add = (e: PointerEvent) => {
        const matrix = svg.current?.getScreenCTM();
        if (!matrix) return;
        const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
        points.current.push({ x, y });
        line.current?.setAttribute("points", points.current.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
    };
    const wipe = () => {
        pointer.current = null;
        points.current = [];
        line.current?.setAttribute("points", "");
    };
    const end = async (e: PointerEvent) => {
        if (e.pointerId !== pointer.current) return;
        const drawn = points.current;
        wipe();
        // A tap is not an attempt.
        if (drawn.length < 2) return;
        const check = await loadRecognizer().catch(() => null);
        // The learner moved on while the recognizer was loading: this result is for an old stroke.
        if (!active.current) return;
        // Nothing to check with (offline): take the stroke rather than block the step.
        onResult(check ? check.evaluate(drawn, d).success : true);
    };

    return (
        <div
            data-trace-canvas=""
            className="absolute inset-0 cursor-crosshair touch-none"
            onPointerDown={(e) => {
                if (e.button || pointer.current !== null) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                pointer.current = e.pointerId;
                add(e);
            }}
            onPointerMove={(e) => e.pointerId === pointer.current && add(e)}
            onPointerUp={end}
            onPointerCancel={(e) => e.pointerId === pointer.current && wipe()}
        >
            <svg ref={svg} viewBox="0 0 109 109" aria-hidden className={`${svgClassName} overflow-visible stroke-ink`}>
                <polyline ref={line} />
            </svg>
        </div>
    );
}
