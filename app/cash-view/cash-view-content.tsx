"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";

const money = (amount: number) => `৳ ${amount.toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function CashViewContent() {
  const [data, setData] = useState<Awaited<ReturnType<ReturnType<typeof getErpApi>["getCashView"]>> | null>(null);
  const [error, setError] = useState("");
  const [accountFilter, setAccountFilter] = useState<number | "all">();

  useEffect(() => {
    let active = true;
    getErpApi().getCashView(accountFilter)
      .then((result) => { if (active) setData(result); })
      .catch((cause: unknown) => { if (active) setError(getErrorMessage(cause)); });
    return () => { active = false; };
  }, [accountFilter]);

  const selectedFilter = accountFilter ?? data?.selectedAccountId ?? "all";

  const metrics = [
    { label: "Account balance", value: data ? money(data.cashBalance) : "—", detail: data?.selectedAccountName ?? "Loading account", icon: "৳" },
    { label: "Money received", value: data ? money(data.moneyIn) : "—", detail: "Received into selected account", icon: "↓" },
    { label: "Money paid", value: data ? money(data.moneyOut) : "—", detail: "Paid from selected account", icon: "↑" },
  ];

  return (
    <div className="import-shell">
      <main className="import-content cash-view-content">
        <nav className="import-breadcrumb" aria-label="Breadcrumb"><Link href="/">Dashboard</Link><span aria-hidden="true">/</span><span>Cash View</span></nav>
        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">◉</span>
            <div><p className="import-eyebrow">CASH MANAGEMENT</p><h1>Cash View</h1><p className="import-subtitle">Review balances and transactions for each payment-method account.</p></div>
          </div>
          <Link className="primary-button cash-record-button" href="/payment"><span aria-hidden="true">+</span>Record payment</Link>
        </div>
        <div className="day-book-date-row">
          <label className="day-book-date-filter">
            <span>Cash account</span>
            <select
              disabled={!data || data.accounts.length === 0}
              onChange={(event) => {
                const value = event.target.value;
                setError("");
                setAccountFilter(value === "all" ? "all" : Number(value));
              }}
              value={String(selectedFilter)}
            >
              <option value="all">All accounts</option>
              {(data?.accounts ?? []).map((account) => (
                <option key={account.id} value={account.id}>{account.name}</option>
              ))}
            </select>
          </label>
        </div>
        <section className="cash-metric-grid" aria-label="Cash summary">
          {metrics.map((metric, index) => (
            <article className="summary-card cash-metric-card" key={metric.label}>
              <div className="card-topline"><span>{metric.label}</span><span className={`metric-icon metric-icon-${index + 1}`} aria-hidden="true">{metric.icon}</span></div>
              <p className="metric-value">{metric.value}</p><p className="metric-detail">{metric.detail}</p>
            </article>
          ))}
        </section>
        {error && <p className="company-logo-error" role="alert">{error}</p>}
        <section className="panel cash-transactions" aria-labelledby="cash-transactions-heading">
          <div className="panel-heading"><div><h2 id="cash-transactions-heading">Account transactions</h2><p>Money received and paid for the selected account.</p></div><span className="cash-only-badge">{data?.selectedAccountName ?? "Loading account…"}</span></div>
          <div className="cash-table-wrap">
            <table className="cash-table">
              <thead><tr><th scope="col">Date</th><th scope="col">Account</th><th scope="col">Details</th><th scope="col">Money in</th><th scope="col">Money out</th><th scope="col">Reference</th></tr></thead>
              <tbody>
                {data?.transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>{transaction.date}</td><td>{transaction.payment_method}</td><td>{transaction.details || transaction.payment_method}</td>
                    <td>{transaction.direction === "in" ? money(transaction.amount) : "—"}</td>
                    <td>{transaction.direction === "out" ? money(transaction.amount) : "—"}</td><td>{transaction.reference || "—"}</td>
                  </tr>
                ))}
                {data && data.transactions.length === 0 && (
                  <tr><td className="cash-empty-cell" colSpan={6}><span className="cash-empty-icon" aria-hidden="true">৳</span><strong>No account transactions yet</strong><span>Payment entries for this account will appear here.</span><Link href="/payment">Record your first payment</Link></td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="cash-data-notice">{data ? `Balances are filtered by ${data.selectedAccountName}.` : "Loading account transactions…"}</p>
        </section>
      </main>
    </div>
  );
}
