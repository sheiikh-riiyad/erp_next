import type { Metadata } from "next";
import OutgoingPaymentWorkspace from "./outgoing-payment-workspace";

export const metadata: Metadata = {
  title: "Outgoing Payments | Your Company Name",
  description: "Record purchases, business expenses, and employee salary payments.",
};

export default function ExpensePage() {
  return <OutgoingPaymentWorkspace />;
}
