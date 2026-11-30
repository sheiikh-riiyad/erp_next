import type { Metadata } from "next";
import CashViewContent from "./cash-view-content";

export const metadata: Metadata = {
  title: "Cash View | Your Company Name",
  description: "Review cash balances and cash transactions.",
};

export default function CashViewPage() {
  return <CashViewContent />;
}
