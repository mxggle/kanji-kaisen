import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
    // A plain string here would drop the site name from the theme pages below.
    title: { default: "Classic practice", template: `%s | ${SITE_NAME}` },
    description: "The classic Kanji Kaisen practice path: learn kanji radical by radical through stroke tracing, quizzes and handwriting challenges.",
    alternates: { canonical: "/practice" },
    openGraph: { title: "Classic practice", type: "website", siteName: "Kanji Kaisen" },
};

// Classic practice keeps its original dark look: the 夜 skin is forced on this
// subtree so its hard-coded colours stay readable when the site is in 墨.
export default function PracticeLayout({ children }: { children: React.ReactNode }) {
    return (
        <div data-skin="night" data-classic className="bg-bg text-ink">
            {children}
        </div>
    );
}
