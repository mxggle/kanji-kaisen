import { notFound } from "next/navigation";
import { scripts, isScript } from "@/lib/hanzi";
import "./hanzi.css";

export const dynamicParams = false;
export function generateStaticParams() {
    return scripts.map(script => ({ script }));
}
export default async function ChineseLayout({ children, params }: {
    children: React.ReactNode;
    params: Promise<{ script: string }>;
}) {
    if (!isScript((await params).script)) notFound();
    return <><noscript><style>{".js-hanzi{display:none!important}"}</style></noscript>{children}</>;
}
