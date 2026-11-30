import type { Metadata } from "next";
import TransactionRegister from "../../components/transaction-register";

export const metadata: Metadata = {
  title: "Expenses | Your Company Name",
  description: "View all recorded expenses.",
};

export default function ExpenseRecordsPage() {
  return <TransactionRegister type="expenses" />;
}
