import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import BusinessListManager from "../business-list-manager";
import { businessLists } from "../business-list-data";

type BusinessListPageProps = {
  params: Promise<{ section: string }>;
};

export function generateStaticParams() {
  return businessLists.map((list) => ({ section: list.id }));
}

export async function generateMetadata({ params }: BusinessListPageProps): Promise<Metadata> {
  const { section } = await params;
  const list = businessLists.find((entry) => entry.id === section);

  return {
    title: list ? `${list.title} | Company Profile` : "Business List | Company Profile",
    description: list?.detail ?? "Manage a company business list.",
  };
}

export default function BusinessListPage({ params }: BusinessListPageProps) {
  return (
    <Suspense fallback={<main className="import-content"><p>Loading business list…</p></main>}>
      <BusinessListContent params={params} />
    </Suspense>
  );
}

async function BusinessListContent({ params }: BusinessListPageProps) {
  const { section } = await params;
  const list = businessLists.find((entry) => entry.id === section);

  if (!list) {
    notFound();
  }

  return <BusinessListManager list={list} />;
}
