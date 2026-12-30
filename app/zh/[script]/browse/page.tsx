import { collectionMetadata } from "@/lib/hanzi/metadata";
import { Collection } from "@/components/Hanzi/Collection";
import type { Script } from "@/lib/hanzi";

export async function generateMetadata({ params }: { params: Promise<{ script: Script }> }) {
    return collectionMetadata((await params).script, "/browse");
}

export default async function Browse({ params }: { params: Promise<{ script: Script }> }) {
    return <Collection script={(await params).script} />;
}
