import type { Metadata } from "next";
import LicenseActivationForm from "./license-activation-form";

export const metadata: Metadata = {
  title: "Activate license | ERP Workspace",
  description: "Activate this device to use ERP Workspace.",
};

export default function LicensePage() {
  return <LicenseActivationForm />;
}
