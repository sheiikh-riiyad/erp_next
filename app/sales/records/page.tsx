import type { Metadata } from "next";
import TransactionRegister from "../../components/transaction-register";

export const metadata: Metadata = {
  title: "Sales | Your Company Name",
  description: "View all recorded sales.",
};

export default function SalesRecordsPage() {
  return <TransactionRegister type="sales" />;
}
