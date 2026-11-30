import { notFound } from "next/navigation";
import { Suspense } from "react";
import CustomerLedger from "./customer-ledger";

type CustomerPageProps = {
  params: Promise<{ id: string }>;
};

export default function CustomerPage({ params }: CustomerPageProps) {
  return (
    <Suspense fallback={<main className="import-content"><p>Loading customer ledger…</p></main>}>
      <CustomerPageContent params={params} />
    </Suspense>
  );
}

async function CustomerPageContent({ params }: CustomerPageProps) {
  const { id } = await params;
  const customerId = Number(id);

  if (!Number.isSafeInteger(customerId) || customerId < 1) notFound();

  return <CustomerLedger customerId={customerId} />;
}
