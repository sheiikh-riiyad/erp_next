import type { Metadata } from "next";
import PaddyEntryForm from "./paddy-entry-form";

export const metadata: Metadata = {
  title: "Import Paddy | Your Company Name",
  description: "Record an incoming paddy purchase.",
};

export default function ImportPaddyPage() {
  return <PaddyEntryForm />;
}
