import type { Metadata } from "next";
import TransactionRegister from "../../components/transaction-register";

export const metadata: Metadata = {
  title: "Paddy entries | Your Company Name",
  description: "View all recorded paddy crushing entries.",
};

export default function PaddyRecordsPage() {
  return <TransactionRegister type="paddy" />;
}
