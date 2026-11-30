import { notFound } from "next/navigation";
import { Suspense } from "react";
import SupplierLedger from "./supplier-ledger";

type SupplierPageProps = {
  params: Promise<{ id: string }>;
};

export default function SupplierPage({ params }: SupplierPageProps) {
  return (
    <Suspense fallback={<main className="import-content"><p>Loading supplier profile…</p></main>}>
      <SupplierPageContent params={params} />
    </Suspense>
  );
}

async function SupplierPageContent({ params }: SupplierPageProps) {
  const { id } = await params;
  const supplierId = Number(id);

  if (!Number.isSafeInteger(supplierId) || supplierId < 1) {
    notFound();
  }

  return <SupplierLedger supplierId={supplierId} />;
}
