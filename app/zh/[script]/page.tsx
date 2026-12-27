import { Gallery } from "@/components/Gallery/Gallery";
import { galleryData } from "@/components/Gallery/data";
import { type Script, home, title } from "@/lib/hanzi";

type Props = { params: Promise<{ script: Script }> };
export async function generateMetadata({ params }: Props) {
    const { script } = await params;
    return { title: `${title(script)} Chinese character gallery`, alternates: { canonical: home(script) },
        description: "Explore 137 Chinese characters from oracle bone inscriptions to print, with Mandarin pinyin and English meanings." };
}
export default async function HanziGallery({ params }: Props) {
    const { script } = await params;
    return <Gallery key={script} data={galleryData(script)} />;
}
