import type { Metadata } from "next";
import PaymentEntryForm from "./payment-entry-form";

export const metadata: Metadata = {
  title: "Payment | Your Company Name",
  description: "Record money received or paid by the business.",
};

export default function PaymentPage() {
  return <PaymentEntryForm />;
}
