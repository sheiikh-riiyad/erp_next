"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getErpApi, getErrorMessage } from "../../../lib/erp-api";
import type { CustomerLedgerData } from "../../../types/erp-api";

function money(amount: number) {
  return `৳ ${Math.abs(amount).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function CustomerLedger({ customerId }: { customerId: number }) {
  const [ledger, setLedger] = useState<CustomerLedgerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getErpApi().getCustomerLedger(customerId)
      .then((data) => { if (active) setLedger(data); })
      .catch((cause: unknown) => { if (active) setError(getErrorMessage(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [customerId]);

  const balance = ledger?.receivableBalance ?? 0;
  const balanceLabel = balance > 0
    ? "Customer owes you"
    : balance < 0
      ? "Customer credit / overpayment"
      : "Account settled";

  return (
    <div className="import-shell">
      <main className="import-content company-list-page">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link><span aria-hidden="true">/</span>
          <Link href="/contacts">Suppliers &amp; Customers</Link><span aria-hidden="true">/</span>
          <span>{ledger?.customer.name ?? "Customer ledger"}</span>
        </nav>
        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">♙</span>
            <div>
              <p className="import-eyebrow">CUSTOMER LEDGER</p>
              <h1>{ledger?.customer.name ?? (loading ? "Loading customer…" : "Customer ledger")}</h1>
              <p className="import-subtitle">{ledger?.customer.phone ? `Phone: ${ledger.customer.phone}` : "Sales and receipts for this customer."}</p>
            </div>
          </div>
          <Link className="secondary-button supplier-ledger-edit-link" href="/contacts">All contacts</Link>
        </div>
        {error && <p className="company-list-error" role="alert">{error}</p>}
        {ledger && (
          <>
            <div className="supplier-ledger-summary">
              <article className="summary-card">
                <div className="card-topline"><span>{balanceLabel}</span><span className="metric-icon metric-icon-2">৳</span></div>
                <p className="metric-value">{money(balance)}</p>
                <p className="metric-detail">{balance > 0 ? "Unpaid balance from sales." : balance < 0 ? "Payments exceed recorded sales." : "No amount is currently due."}</p>
              </article>
            </div>
            <section className="panel company-list-panel" aria-labelledby="customer-ledger-heading">
              <div className="panel-heading">
                <div><h2 id="customer-ledger-heading">Account ledger</h2><p>Sales increase the balance; payments received reduce it.</p></div>
                <span className="cash-only-badge">{ledger.entries.length} entries</span>
              </div>
              <div className="cash-table-wrap">
                <table className="cash-table hr-table supplier-ledger-table">
                  <thead><tr>
                    <th scope="col">Date</th><th scope="col">Entry</th><th scope="col">Details</th>
                    <th scope="col">Reference</th><th scope="col">Sale amount</th>
                    <th scope="col">Received</th><th scope="col">Balance</th>
                  </tr></thead>
                  <tbody>
                    {ledger.entries.map((entry, index) => (
                      <tr key={`${entry.type}-${entry.date}-${index}`}>
                        <td>{entry.date}</td><td>{entry.type}</td><td>{entry.details || "—"}</td>
                        <td>{entry.reference || "—"}</td>
                        <td>{entry.saleAmount ? money(entry.saleAmount) : "—"}</td>
                        <td>{entry.paymentAmount ? money(entry.paymentAmount) : "—"}</td>
                        <td>{money(entry.receivableBalance)}</td>
                      </tr>
                    ))}
                    {ledger.entries.length === 0 && (
                      <tr><td className="cash-empty-cell" colSpan={7}>
                        <span className="cash-empty-icon" aria-hidden="true">♙</span>
                        <strong>No ledger entries yet</strong>
                        <span>Sales and payments recorded for this customer will appear here.</span>
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
