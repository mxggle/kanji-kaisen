import { Collection } from "@/components/Hanzi/Collection";
import type { Script } from "@/lib/hanzi";

export const metadata = { title: "Browse Chinese characters" };

export default async function Browse({ params }: { params: Promise<{ script: Script }> }) {
    return <Collection script={(await params).script} />;
}
