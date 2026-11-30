"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";

const subscribe = () => () => {};
const getServerDate = () => "";

const getLocalDate = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const dailySections = [
  { title: "Paddy entries", type: "Paddy entry", description: "Paddy imported on this date", href: "/import-paddy", action: "Add paddy entry", icon: "↓" },
  { title: "Sales", type: "Sale", description: "Sales recorded on this date", href: "/sales", action: "Add sale", icon: "↗" },
  { title: "Purchases", type: "Purchase", description: "Purchases recorded on this date", href: "/purchase", action: "Add purchase", icon: "↙" },
  { title: "Cash in", type: "Cash in", description: "Money received on this date", href: "/payment", action: "Record cash in", icon: "↓" },
  { title: "Cash out", type: "Cash out", description: "Money paid on this date", href: "/payment", action: "Record cash out", icon: "↑" },
] as const;

const money = (amount: number) => `৳ ${amount.toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function DayBookView() {
  const today = useSyncExternalStore(subscribe, getLocalDate, getServerDate);
  const [selectedDate, setSelectedDate] = useState("");
  const [result, setResult] = useState<{
    date: string;
    data: Awaited<ReturnType<ReturnType<typeof getErpApi>["getDayBook"]>>;
  } | null>(null);
  const [failure, setFailure] = useState<{ date: string; message: string } | null>(null);
  const date = selectedDate || today;
  const data = result?.date === date ? result.data : null;
  const error = failure?.date === date ? failure.message : "";

  useEffect(() => {
    if (!date) return;
    let active = true;
    getErpApi().getDayBook(date)
      .then((dayBook) => { if (active) setResult({ date, data: dayBook }); })
      .catch((cause: unknown) => { if (active) setFailure({ date, message: getErrorMessage(cause) }); });
    return () => { active = false; };
  }, [date]);

  return (
    <div className="import-shell">
      <main className="import-content cash-view-content">
        <nav className="import-breadcrumb" aria-label="Breadcrumb"><Link href="/">Dashboard</Link><span aria-hidden="true">/</span><span>Day Book</span></nav>
        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">▤</span>
            <div><p className="import-eyebrow">TRANSACTIONS</p><h1>Day Book</h1><p className="import-subtitle">Review paddy entries, sales, purchases, and cash flow.</p></div>
          </div>
          <span className="entry-status"><span /> Daily activity</span>
        </div>

        <div className="day-book-date-row">
          <label className="day-book-date-filter">
            <span>Filter by date</span>
            <input aria-label="Filter Day Book by date" onChange={(event) => setSelectedDate(event.target.value)} type="date" value={date} />
          </label>
        </div>

        {error && <p className="company-logo-error" role="alert">{error}</p>}
        <section className="day-book-sections" aria-label="Business activity for selected date">
          {dailySections.map((section) => {
            const entries = data?.transactions.filter((transaction) => transaction.type === section.type) ?? [];
            return (
              <article className="panel day-book-section" key={section.type}>
                <div className="day-book-section-heading">
                  <span className="day-book-section-icon" aria-hidden="true">{section.icon}</span>
                  <div><h2>{section.title}</h2><p>{section.description}</p></div>
                </div>
                <div className="day-book-section-empty">
                  {entries.length ? entries.map((entry, index) => (
                    <p key={`${entry.type}-${index}`}><strong>{entry.details}</strong><span>{money(entry.amount)}</span></p>
                  )) : data ? (
                    <><strong>No entries for this date</strong><Link href={section.href}>{section.action}</Link></>
                  ) : <span>Loading records…</span>}
                </div>
              </article>
            );
          })}
        </section>

        <section className="panel cash-transactions" aria-labelledby="day-book-heading">
          <div className="panel-heading"><div><h2 id="day-book-heading">Ledger for selected date</h2><p>Recorded activity and payment movements for the selected date.</p></div></div>
          <div className="cash-table-wrap">
            <table className="cash-table">
              <thead><tr><th scope="col">Type</th><th scope="col">Details</th><th scope="col">Transaction total</th><th scope="col">Money in</th><th scope="col">Money out</th></tr></thead>
              <tbody>
                {data?.transactions.map((transaction, index) => (
                  <tr key={`${transaction.type}-${transaction.reference}-${index}`}>
                    <td>{transaction.type}</td><td>{transaction.details}</td><td>{money(transaction.amount)}</td>
                    <td>{transaction.moneyIn ? money(transaction.moneyIn) : "—"}</td><td>{transaction.moneyOut ? money(transaction.moneyOut) : "—"}</td>
                  </tr>
                ))}
                {data && data.transactions.length === 0 && (
                  <tr><td className="cash-empty-cell" colSpan={5}><span className="cash-empty-icon" aria-hidden="true">▤</span><strong>No transactions recorded for this date</strong><span>Daily activity will appear here after records are saved.</span></td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="cash-data-notice">{data ? `Money received: ${money(data.moneyIn)} · Money paid: ${money(data.moneyOut)}` : "Loading Day Book…"}</p>
        </section>
      </main>
    </div>
  );
}
