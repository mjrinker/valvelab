import { Suspense } from "react";
import type { Metadata } from "next";
import DesignViewer from "@/components/DesignViewer";

export const metadata: Metadata = { title: "Design" };

export default function DesignPage({ params }: PageProps<"/designs/[id]">) {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading design…</p>}>
      <DesignFromParams params={params} />
    </Suspense>
  );
}

async function DesignFromParams({ params }: { params: PageProps<"/designs/[id]">["params"] }) {
  const { id } = await params;
  return <DesignViewer id={id} />;
}
