import { notFound } from "next/navigation";
import { Suspense } from "react";
import EmployeeSalaryLedger from "./employee-salary-ledger";

type EmployeePageProps = {
  params: Promise<{ id: string }>;
};

export default function EmployeePage({ params }: EmployeePageProps) {
  return (
    <Suspense fallback={<main className="import-content"><p>Loading employee ledger…</p></main>}>
      <EmployeePageContent params={params} />
    </Suspense>
  );
}

async function EmployeePageContent({ params }: EmployeePageProps) {
  const { id } = await params;
  const employeeId = Number(id);

  if (!Number.isSafeInteger(employeeId) || employeeId < 1) notFound();

  return <EmployeeSalaryLedger employeeId={employeeId} />;
}
