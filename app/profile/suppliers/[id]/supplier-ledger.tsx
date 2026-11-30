"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getErpApi, getErrorMessage } from "../../../lib/erp-api";
import type { SupplierLedgerData } from "../../../types/erp-api";

type SupplierLedgerProps = {
  supplierId: number;
};

const money = (amount: number) => `৳ ${Math.abs(amount).toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

const signedMoney = (amount: number) => amount === 0
  ? "—"
  : `${amount > 0 ? "+" : "−"} ${money(amount)}`;

const payableLabel = (balance: number) => balance > 0
  ? "You owe supplier"
  : balance < 0
    ? "Advance paid to supplier"
    : "Payable settled";

const payableDetail = (balance: number) => balance > 0
  ? "Unpaid amount from purchases."
  : balance < 0
    ? "You paid more than the recorded purchases."
    : "There is no amount currently due to the supplier.";

const receivableLabel = (balance: number) => balance > 0
  ? "Supplier owes you"
  : balance < 0
    ? "Supplier credit / overpayment"
    : "Receivable settled";

const receivableDetail = (balance: number) => balance > 0
  ? "Unpaid amount from paddy crushing and sales to this supplier."
  : balance < 0
    ? "Payments received exceed the recorded sales."
    : "There is no amount currently due from the supplier.";

export default function SupplierLedger({ supplierId }: SupplierLedgerProps) {
  const [ledger, setLedger] = useState<SupplierLedgerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getErpApi().getSupplierLedger(supplierId)
      .then((data) => {
        if (active) setLedger(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [supplierId]);

  return (
    <div className="import-shell">
      <main className="import-content company-list-page">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <Link href="/profile">Company Profile</Link>
          <span aria-hidden="true">/</span>
          <Link href="/profile/suppliers">Suppliers</Link>
          <span aria-hidden="true">/</span>
          <span>{ledger?.supplier.name ?? "Supplier profile"}</span>
        </nav>

        <div className="import-page-heading supplier-ledger-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">♙</span>
            <div>
              <p className="import-eyebrow">SUPPLIER PROFILE</p>
              <h1>{ledger?.supplier.name ?? (loading ? "Loading supplier…" : "Supplier ledger")}</h1>
              <p className="import-subtitle">
                {ledger
                  ? [ledger.supplier.address, ledger.supplier.phone, ledger.supplier.email].filter(Boolean).join(" · ") || "Payables and receivables are tracked separately."
                  : "Payables and receivables are tracked separately."}
              </p>
            </div>
          </div>
          <Link className="secondary-button supplier-ledger-edit-link" href="/profile/suppliers">
            Manage suppliers
          </Link>
        </div>

        {error && <p className="company-list-error" role="alert">{error}</p>}

        {ledger && (
          <>
            <div className="supplier-ledger-summary">
              <article className="summary-card">
                <div className="card-topline"><span>{payableLabel(ledger.payableBalance)}</span><span className="metric-icon metric-icon-1">৳</span></div>
                <p className="metric-value">{money(ledger.payableBalance)}</p>
                <p className="metric-detail">{payableDetail(ledger.payableBalance)}</p>
              </article>
              <article className="summary-card">
                <div className="card-topline"><span>{receivableLabel(ledger.receivableBalance)}</span><span className="metric-icon metric-icon-2">৳</span></div>
                <p className="metric-value">{money(ledger.receivableBalance)}</p>
                <p className="metric-detail">{receivableDetail(ledger.receivableBalance)}</p>
              </article>
            </div>

            <section className="panel company-list-panel" aria-labelledby="supplier-ledger-heading">
              <div className="panel-heading">
                <div>
                  <h2 id="supplier-ledger-heading">Account ledger</h2>
                  <p>Payables and receivables are separate. A + increases a balance; a − reduces it. A negative balance means an advance or credit.</p>
                </div>
                <span className="cash-only-badge">{ledger.entries.length} entries</span>
              </div>

              <div className="cash-table-wrap">
                <table className="cash-table supplier-ledger-table">
                  <thead>
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">Entry</th>
                      <th scope="col">Details</th>
                      <th scope="col">Reference</th>
                      <th scope="col">Payable change</th>
                      <th scope="col">Payable balance</th>
                      <th scope="col">Receivable change</th>
                      <th scope="col">Receivable balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledger.entries.map((entry, index) => (
                      <tr key={`${entry.type}-${entry.date}-${index}`}>
                        <td>{entry.date}</td>
                        <td>{entry.type}</td>
                        <td>{entry.details || "—"}</td>
                        <td>{entry.reference || "—"}</td>
                        <td>{signedMoney(entry.payableIncrease - entry.payablePayment)}</td>
                        <td>{signedMoney(entry.payableBalance)}</td>
                        <td>{signedMoney(entry.receivableIncrease - entry.receivablePayment)}</td>
                        <td>{signedMoney(entry.receivableBalance)}</td>
                      </tr>
                    ))}
                    {ledger.entries.length === 0 && (
                      <tr>
                        <td className="cash-empty-cell" colSpan={8}>
                          <span className="cash-empty-icon" aria-hidden="true">♙</span>
                          <strong>No ledger entries yet</strong>
                          <span>Purchases, paddy imports, sales, and payments for this supplier will appear here.</span>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="cash-data-notice">Purchases increase what you owe. Paddy crushing and matching sales increase what the supplier owes you.</p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
