import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLiveAmp, listAmps } from "@/data/catalog";
import AmpView from "@/components/AmpView";

export async function generateStaticParams() {
  return (await listAmps()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/amps/[slug]">): Promise<Metadata> {
  const amp = (await getLiveAmp((await params).slug))?.amp;
  return { title: amp?.name ?? "Not found", description: amp?.summary };
}

export default async function AmpPage({ params }: PageProps<"/amps/[slug]">) {
  const live = await getLiveAmp((await params).slug);
  if (!live) notFound();
  return <AmpView live={live} />;
}
