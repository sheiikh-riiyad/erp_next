import Link from "next/link";
import type { Metadata } from "next";
import CompanySetupCards from "./company-setup-cards";
import CompanyProfileOverview from "./company-profile-overview";

export const metadata: Metadata = {
  title: "Company Profile | Your Company Name",
  description: "View company details and business setup lists.",
};

export default function CompanyProfilePage() {
  return (
    <div className="import-shell">
      <main className="import-content company-profile-page">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <span>Company Profile</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">○</span>
            <div>
              <p className="import-eyebrow">BUSINESS PROFILE</p>
              <h1>Company Profile</h1>
              <p className="import-subtitle">Company details and business setup lists.</p>
            </div>
          </div>
        </div>

        <CompanyProfileOverview />
        <CompanySetupCards />
      </main>
    </div>
  );
}
