// Where a visit came from, for our own posts and sister sites. Vercel's Pro plan doesn't report
// UTM parameters, so the tag travels with each event for the rest of the tab's session.

const KEY = "kanji-campaign";
const TAG = /^[a-z0-9_-]{1,40}$/i;

/** "source/campaign" from a query string, or null. Anything but a short plain tag is dropped. */
export function campaignFrom(search: string): string | null {
    const params = new URLSearchParams(search);
    const tags = [params.get("utm_source"), params.get("utm_campaign")].filter((t): t is string => t !== null && TAG.test(t));
    return params.has("utm_source") && tags.length ? tags.join("/").toLowerCase() : null;
}

/** This session's campaign: the address bar first, then what an earlier page stored. */
export function currentCampaign(): string | null {
    const found = campaignFrom(window.location.search);
    try {
        if (found) window.sessionStorage.setItem(KEY, found);
        return found ?? window.sessionStorage.getItem(KEY);
    } catch {
        return found;
    }
}
