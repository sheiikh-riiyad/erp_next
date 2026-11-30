import type { Metadata } from "next";
import HrDirectory from "./hr-directory";

export const metadata: Metadata = {
  title: "HR | Your Company Name",
  description: "Manage employees and their work status.",
};

export default function HrPage() {
  return <HrDirectory />;
}
