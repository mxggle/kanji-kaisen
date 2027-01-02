import { getKanji } from "@/lib/atlas";
import { kanjiPath } from "@/lib/atlas/paths";
import { repairDoubleEncoded } from "@/lib/repair-path";

// Reached through the rewrite in next.config.ts, never linked.
export function GET(request: Request) {
    // After a rewrite `request.url` can still be the address the visitor asked for.
    const url = new URL(request.url);
    const char = repairDoubleEncoded(url.searchParams.get("path") ?? url.pathname.split("/").at(-1) ?? "");
    if (!char || !getKanji(char)) return new Response("Not found", { status: 404 });
    return new Response(null, { status: 308, headers: { Location: kanjiPath(char) } });
}
