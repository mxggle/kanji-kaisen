// Return visits, counted in the browser: Vercel's visitor id only lasts a day, so it can't
// tell whether anyone comes back. Nothing here identifies a person.

export interface VisitRecord {
    /** Local calendar day of the last visit, YYYY-MM-DD. */
    last: string;
    /** Different days this browser has visited. */
    days: number;
}

export type VisitGap = "new" | "1" | "2-7" | "8-30" | "31+";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function parseVisit(raw: string | null): VisitRecord | null {
    try {
        const v = JSON.parse(raw ?? "null") as Partial<VisitRecord> | null;
        if (!v || typeof v.last !== "string" || !DAY.test(v.last) || !Number.isInteger(v.days) || v.days! < 1) return null;
        return { last: v.last, days: v.days! };
    } catch {
        return null;
    }
}

export const localDay = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The record to store and the event to send, or null when today is already counted. */
export function recordVisit(previous: VisitRecord | null, today: string): { record: VisitRecord; gap: VisitGap; days: string } | null {
    if (!previous) return { record: { last: today, days: 1 }, gap: "new", days: "1" };
    const passed = Math.round((Date.parse(today) - Date.parse(previous.last)) / 86_400_000);
    if (!(passed > 0)) return null;
    const days = previous.days + 1;
    return {
        record: { last: today, days },
        gap: passed === 1 ? "1" : passed <= 7 ? "2-7" : passed <= 30 ? "8-30" : "31+",
        days: days <= 3 ? String(days) : days <= 7 ? "4-7" : "8+",
    };
}
