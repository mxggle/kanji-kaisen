import { collectionMetadata } from "@/lib/hanzi/metadata";
import { Gallery } from "@/components/Gallery/Gallery";
import { galleryData } from "@/components/Gallery/data";
import { type Script } from "@/lib/hanzi";

type Props = { params: Promise<{ script: Script }> };
export async function generateMetadata({ params }: { params: Promise<{ script: Script }> }) {
    return collectionMetadata((await params).script, "");
}

export default async function HanziGallery({ params }: Props) {
    const { script } = await params;
    return <Gallery key={script} data={galleryData(script)} />;
}
