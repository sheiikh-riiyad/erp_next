import type { Metadata } from "next";
import TransactionRegister from "../../components/transaction-register";

export const metadata: Metadata = {
  title: "Purchases | Your Company Name",
  description: "View all recorded purchases.",
};

export default function PurchaseRecordsPage() {
  return <TransactionRegister type="purchases" />;
}
