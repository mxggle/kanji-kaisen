import { type RefObject, useEffect, useState } from "react";

/** Asks the tucked header to show (true) or to go away (false): the gallery sends it as the wall moves. */
export const HEADER_EVENT = "kk:header";
export const peekHeader = (open: boolean) => window.dispatchEvent(new CustomEvent(HEADER_EVENT, { detail: open }));

/** ms it stays: after the mouse leaves, and when nothing holds it open. */
const AFTER_MOUSE = 600;
const ON_ITS_OWN = 3500;

/**
 * On the home page the header is tucked above the screen with only its handle
 * showing. It comes down when the handle is clicked or pulled, the mouse
 * reaches the top edge, the keyboard focus enters it, or the gallery asks;
 * it goes back by itself unless the mouse or the keyboard is in it.
 */
export function useTuckedHeader(header: RefObject<HTMLElement | null>, handle: RefObject<HTMLElement | null>, tucked: boolean) {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const el = header.current, grip = handle.current;
        if (!tucked || !el || !grip) return;
        const abort = new AbortController();
        const { signal } = abort;
        // Touch screens can report a mouse resting at 0,0 that isn't there.
        const canHover = window.matchMedia("(hover: hover)").matches;
        let isOpen = false, hovering = false, timer = 0;
        let pull: { y: number; done: boolean } | null = null;

        const typing = () => {
            const at = document.activeElement;
            return !!el.querySelector("details[open]") || (!!at && at !== grip && el.contains(at) && at.matches(":focus-visible"));
        };
        const set = (next: boolean) => {
            isOpen = next;
            setOpen(next);
        };
        const leaveIn = (ms: number) => {
            clearTimeout(timer);
            timer = window.setTimeout(() => (hovering || typing() ? leaveIn(ms) : set(false)), ms);
        };
        const show = () => {
            set(true);
            leaveIn(ON_ITS_OWN);
        };

        window.addEventListener(HEADER_EVENT, (e) => ((e as CustomEvent<boolean>).detail ? show() : hovering || typing() || set(false)), { signal });
        window.addEventListener("pointermove", (e) => e.pointerType === "mouse" && !e.buttons && e.clientY <= 4 && !isOpen && show(), { signal, passive: true });
        el.addEventListener("pointerenter", (e) => (hovering = e.pointerType === "mouse" && canHover), { signal });
        el.addEventListener("pointerleave", (e) => {
            if (e.pointerType !== "mouse") return; // a finger lifting is not leaving
            hovering = false;
            if (isOpen) leaveIn(AFTER_MOUSE);
        }, { signal });
        el.addEventListener("pointerdown", () => isOpen && leaveIn(ON_ITS_OWN), { signal });
        el.addEventListener("focusin", () => typing() && show(), { signal });

        // The handle: click it, or pull it down and push it up.
        grip.addEventListener("pointerdown", (e) => {
            grip.setPointerCapture(e.pointerId);
            pull = { y: e.clientY, done: false };
        }, { signal });
        grip.addEventListener("pointermove", (e) => {
            if (!pull || pull.done || Math.abs(e.clientY - pull.y) < 10) return;
            pull.done = true;
            if (e.clientY > pull.y) show();
            else set(false);
        }, { signal });
        grip.addEventListener("click", () => {
            const pulled = pull?.done;
            pull = null;
            if (pulled) return;
            if (isOpen) set(false);
            else show();
        }, { signal });

        return () => {
            abort.abort();
            clearTimeout(timer);
            setOpen(false);
        };
    }, [header, handle, tucked]);

    return open;
}
