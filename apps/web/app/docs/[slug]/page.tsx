import { notFound } from "next/navigation";
import { MarketingFooter, MarketingNav } from "../../../components/marketing";
import {
  DocArticleView,
  DocsShell,
} from "../../../components/doc-article";
import { docs } from "../../../lib/docs";

export function generateStaticParams() {
  return docs.map((d) => ({ slug: d.slug }));
}

export default async function DocPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!docs.some((d) => d.slug === slug)) notFound();

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1 bg-[#020204]">
        <DocsShell>
          <DocArticleView slug={slug} />
        </DocsShell>
      </main>
      <MarketingFooter />
    </div>
  );
}
