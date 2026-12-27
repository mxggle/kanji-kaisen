import { home, type Script } from "@/lib/hanzi";
export function chinesePlaces(script: Script) {
    const base = home(script);
    const simple = script === "simplified";
    return [
        { place: "wall", href: base, label: "Gallery", jp: "文" },
        { place: "learn", href: base + "/learn", label: "Learn", jp: simple ? "学" : "學" },
        { place: "browse", href: base + "/browse", label: "Browse", jp: "探" },
        { place: "practice", href: base + "/practice", label: "Practice", jp: simple ? "练" : "練" },
    ];
}

export function chinesePlace(path: string) {
    const section = path.split("/")[3];
    return section === "hanzi" ? "learn" : section === "search" ? "browse" : section || "wall";
}
