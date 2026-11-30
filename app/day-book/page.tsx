import type { Metadata } from "next";
import DayBookView from "./day-book-view";

export const metadata: Metadata = {
  title: "Day Book | Your Company Name",
  description: "Review today's paddy entries, sales, purchases, and cash flow.",
};

export default function DayBookPage() {
  return <DayBookView />;
}
