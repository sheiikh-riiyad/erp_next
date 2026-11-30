"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { COMPANY_PROFILE_UPDATED_EVENT, getErpApi, getErrorMessage } from "../lib/erp-api";
import { menuItems } from "../navigation-items";

const quickLinks = [
  { label: "Import Paddy", href: "/import-paddy/records" },
  { label: "Sales", href: "/sales/records" },
  { label: "Purchase", href: "/purchase/records" },
  { label: "Expenses", href: "/expense/records" },
  { label: "Contacts", href: "/contacts" },
];

export default function ErpNavigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [companyName, setCompanyName] = useState("Your Company Name");
  const [profileError, setProfileError] = useState("");
  const pathname = usePathname();

  useEffect(() => {
    let active = true;
    const loadCompanyName = () => {
      getErpApi().getCompanyProfile()
        .then((profile) => {
          if (!active) return;
          setCompanyName(profile.name.trim() || "Company name not set");
          setProfileError("");
        })
        .catch((error: unknown) => {
          if (active) setProfileError(getErrorMessage(error));
        });
    };
    const handleProfileUpdate = (event: Event) => {
      const name = (event as CustomEvent<string>).detail;
      if (typeof name === "string" && name.trim()) {
        setCompanyName(name.trim());
        setProfileError("");
      }
    };

    loadCompanyName();
    window.addEventListener(COMPANY_PROFILE_UPDATED_EVENT, handleProfileUpdate);
    return () => {
      active = false;
      window.removeEventListener(COMPANY_PROFILE_UPDATED_EVENT, handleProfileUpdate);
    };
  }, []);

  if (pathname === "/login") return null;

  return (
    <>
      <header className="topbar">
        <button
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          className={`menu-toggle${menuOpen ? " is-open" : ""}`}
          onClick={() => setMenuOpen(!menuOpen)}
          type="button"
        >
          <span />
          <span />
          <span />
        </button>
        <Link className="brand" href="/" aria-label={`${companyName} home`} title={profileError || undefined}>
          {companyName}
        </Link>
        <nav className="topbar-links" aria-label="Quick navigation">
          {quickLinks.map((item) => {
            const isCurrent = pathname === item.href
              || (item.href === "/contacts" && (pathname.startsWith("/profile/suppliers/") || pathname.startsWith("/profile/customers/")));
            return (
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={`topbar-link${isCurrent ? " topbar-link-current" : ""}`}
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Link className="profile-button" href="/profile" aria-label="Open company profile">
          <span className="profile-initial">{companyName.trim().charAt(0).toUpperCase() || "Y"}</span>
        </Link>
      </header>

      {menuOpen && (
        <button
          aria-label="Close navigation menu"
          className="menu-backdrop"
          onClick={() => setMenuOpen(false)}
          type="button"
        />
      )}
      <nav className={`sidebar${menuOpen ? " sidebar-open" : ""}`} aria-label="Main navigation">
        <div className="sidebar-heading">WORKSPACE</div>
        {menuItems.map((item) => {
          const isDashboardPage = item.target === "dashboard" && pathname === "/";
          const isImportPage = item.target === "import-paddy" && pathname === "/import-paddy";
          const isSalesPage = item.target === "add-sales" && pathname === "/sales";
          const isPurchasePage = item.target === "add-purchase" && pathname === "/purchase";
          const isExpensePage = item.target === "add-expense" && pathname === "/expense";
          const isPaymentPage = item.target === "payment" && pathname === "/payment";
          const isCashViewPage = item.target === "cash-view" && pathname === "/cash-view";
          const isDayBookPage = item.target === "day-book" && pathname === "/day-book";
          const isHrPage = item.target === "hr" && pathname === "/hr";
          const isProfilePage = item.target === "profile" && pathname === "/profile";
          const href = item.target === "dashboard"
            ? "/"
            : item.target === "import-paddy"
              ? "/import-paddy"
              : item.target === "add-sales"
                ? "/sales"
                : item.target === "add-purchase"
                  ? "/purchase"
                  : item.target === "add-expense"
                    ? "/expense"
                    : item.target === "payment"
                      ? "/payment"
                      : item.target === "day-book"
                        ? "/day-book"
                      : item.target === "cash-view"
                        ? "/cash-view"
                        : item.target === "hr"
                          ? "/hr"
                          : item.target === "profile"
                          ? "/profile"
                            : pathname === "/"
                              ? `#${item.target}`
                              : `/#${item.target}`;

          return (
            <Link
              aria-current={isDashboardPage || isImportPage || isSalesPage || isPurchasePage || isExpensePage || isPaymentPage || isCashViewPage || isDayBookPage || isHrPage || isProfilePage ? "page" : undefined}
              className={`nav-item${isDashboardPage || isImportPage || isSalesPage || isPurchasePage || isExpensePage || isPaymentPage || isCashViewPage || isDayBookPage || isHrPage || isProfilePage ? " nav-item-current" : ""}`}
              href={href}
              key={item.target}
              onClick={() => setMenuOpen(false)}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
        <div className="sidebar-footer">
          <span className="status-dot" />
          All changes saved
        </div>
      </nav>
    </>
  );
}
