"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";
import { campaignFrom } from "@/lib/campaign";
import { localDay, parseVisit, recordVisit } from "@/lib/visits";

const KEY = "kanji-visits";

/** Sends `campaign_visit` for tagged links, and `visit_day` the first time this browser opens the site on a given day. */
export function VisitTracker() {
    useEffect(() => {
        if (campaignFrom(window.location.search)) trackEvent("campaign_visit");
        try {
            const visit = recordVisit(parseVisit(window.localStorage.getItem(KEY)), localDay(new Date()));
            if (!visit) return;
            window.localStorage.setItem(KEY, JSON.stringify(visit.record));
            trackEvent("visit_day", { gap: visit.gap, days: visit.days });
        } catch {
            // Storage is blocked: a return can't be recognised, so nothing is sent.
        }
    }, []);
    return null;
}
