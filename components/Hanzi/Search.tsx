import { Search as Icon } from "lucide-react";
import { home, type Script } from "@/lib/hanzi";

export function Search({ script, initial = "", compact = false }: { script: Script; initial?: string; compact?: boolean }) {
    return (
        <form role="search" action={home(script) + "/search"} className="flex w-full items-center rounded-full border border-line-2 bg-card pl-4 focus-within:border-ink">
            <input type="search" name="q" defaultValue={initial} placeholder={compact ? "Hanzi or pinyin" : "Character, pinyin or English"} aria-label="Search Chinese characters"
                className={`min-w-0 flex-1 bg-transparent placeholder:text-ink-3 focus:outline-none ${compact ? "h-10 text-sm" : "h-12 text-base"}`} />
            <button aria-label="Search" className="grid size-10 shrink-0 cursor-pointer place-items-center text-ink-2 hover:text-ink"><Icon size={18} /></button>
        </form>
    );
}
