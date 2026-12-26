import type { Metadata } from "next";
import { Gallery } from "@/components/Gallery/Gallery";
import { galleryData } from "@/components/Gallery/data";
import { SITE_DESCRIPTION } from "@/lib/site";

export const metadata: Metadata = {
    alternates: { canonical: "/" },
    openGraph: { title: "Kanji Kaisen – kanji atlas", description: SITE_DESCRIPTION, url: "/", type: "website", siteName: "Kanji Kaisen" }, // image: opengraph-image.png
    twitter: { card: "summary_large_image" },
};

export const dynamic = "force-static";

/** The gallery is the front door; the atlas starts at /learn. */
export default function HomePage() {
    return <Gallery data={galleryData()} />;
}
