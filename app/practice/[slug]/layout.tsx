import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { atlasMetadata } from "@/components/Atlas/metadata";
import { CATEGORIES, getCategoryFromSlug, getCategorySlug } from "@/lib/atlas/categories";

// The practice page itself is a client component; this server layout gives
// unknown slugs a real 404 status and prerenders the ten known ones.
export const dynamicParams = false;

export function generateStaticParams() {
    return CATEGORIES.map((category) => ({ slug: getCategorySlug(category) }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const category = getCategoryFromSlug(slug);
    if (!category) return {};
    return atlasMetadata({
        title: `${category} – classic practice`,
        description: `Classic step-by-step practice for the ${category} radicals: stroke tracing, quizzes and handwriting challenges for each kanji.`,
        path: `/practice/${slug}`,
    });
}

export default async function PracticeCategoryLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}) {
    if (!getCategoryFromSlug((await params).slug)) notFound();
    return children;
}
