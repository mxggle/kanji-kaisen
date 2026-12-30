import { SITE_NAME } from "../site";
import { home, title, type Script } from "./index";

export function chineseMetadata(title: string, description: string, url: string, article = false) {
    return {
        title, description,
        alternates: { canonical: url },
        openGraph: { title, description, url, type: article ? "article" : "website", siteName: SITE_NAME },
    };
}

export function collectionMetadata(script: Script, section: "" | "/learn" | "/browse") {
    const name = title(script);
    const heading = section === "/learn" ? `Learn ${name} Chinese characters`
        : section === "/browse" ? `Browse ${name} Chinese characters` : `${name} Chinese character gallery`;
    return chineseMetadata(heading,
        `Explore 137 ${name} Chinese characters with Mandarin pinyin, English meanings and links to Japanese forms.`,
        home(script) + section);
}
