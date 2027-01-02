import { entryPath } from "@/lib/hanzi";
import type { GalleryData } from "./types";

/** Straight into the four steps (#learn). The Chinese editions have no such layer: there it is the character's page. */
export const learnPath = (char: string, script?: GalleryData["script"]) => entryPath(char, script) + (script ? "" : "#learn");
