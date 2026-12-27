import { Collection } from "@/components/Hanzi/Collection";
import type { Script } from "@/lib/hanzi";

// EditionMenu needs this request's query in the initial HTML, even with JS disabled.
export const dynamic = "force-dynamic";

export const metadata = { title: "Search Chinese characters", robots: { index: false } };

export default async function SearchPage({ params, searchParams }: {
    params: Promise<{ script: Script }>;
    searchParams: Promise<{ q?: string | string[] }>;
}) {
    const { q } = await searchParams;
    return <Collection script={(await params).script} q={(Array.isArray(q) ? q[0] : q)?.trim().slice(0, 100)} />;
}
