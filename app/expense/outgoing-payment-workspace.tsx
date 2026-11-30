"use client";

import Link from "next/link";
import { useState } from "react";
import ExpenseEntryForm from "./expense-entry-form";
import SalaryPaymentForm from "./salary-payment-form";
import PurchaseEntryForm from "../purchase/purchase-entry-form";

const paymentTypes = [
  { id: "purchase", label: "Purchase", description: "Pay suppliers for purchased goods." },
  { id: "expense", label: "Expense", description: "Record everyday business costs." },
  { id: "salary", label: "Salary", description: "Pay an active employee." },
] as const;

type PaymentType = (typeof paymentTypes)[number]["id"];

const recordsHref: Record<PaymentType, string> = {
  purchase: "/purchase/records",
  expense: "/expense/records",
  salary: "/hr",
};

export default function OutgoingPaymentWorkspace() {
  const [selectedType, setSelectedType] = useState<PaymentType>("expense");

  return (
    <div className="import-shell outgoing-workspace">
      <header className="import-content outgoing-workspace-header">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <span>Outgoing Payments</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">৳</span>
            <div>
              <p className="import-eyebrow">MONEY OUT</p>
              <h1>Outgoing Payments</h1>
              <p className="import-subtitle">Record supplier purchases, business expenses, and employee salaries.</p>
            </div>
          </div>
          <Link className="outgoing-records-link" href={recordsHref[selectedType]}>
            {selectedType === "salary" ? "Open HR" : `View ${selectedType} records`} <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="outgoing-payment-tabs" role="group" aria-label="Outgoing payment type">
          {paymentTypes.map((type, index) => (
            <button
              aria-pressed={selectedType === type.id}
              className={`outgoing-payment-tab${selectedType === type.id ? " outgoing-payment-tab-active" : ""}`}
              key={type.id}
              onClick={() => setSelectedType(type.id)}
              type="button"
            >
              <span className="outgoing-tab-number">0{index + 1}</span>
              <span className="outgoing-tab-copy">
                <strong>{type.label}</strong>
                <small>{type.description}</small>
              </span>
            </button>
          ))}
        </div>
      </header>

      <div className="outgoing-payment-panel" aria-label={`${selectedType} payment form`} role="region">
        {selectedType === "purchase" && <PurchaseEntryForm embedded />}
        {selectedType === "expense" && <ExpenseEntryForm embedded />}
        {selectedType === "salary" && (
          <main className="import-content outgoing-embedded-main">
            <SalaryPaymentForm />
          </main>
        )}
      </div>
    </div>
  );
}
