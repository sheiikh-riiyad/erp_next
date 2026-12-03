"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import { notifyActionAlert } from "../components/action-alert";
import EditModal from "../components/edit-modal";
import { useWorkspacePermissions } from "../lib/permissions";

const money = (amount: number) => `৳ ${amount.toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function CashViewContent() {
  const permissions = useWorkspacePermissions();
  const hasEntryActions = permissions.canEditEntry || permissions.canDeleteEntry;
  const [data, setData] = useState<Awaited<ReturnType<ReturnType<typeof getErpApi>["getCashView"]>> | null>(null);
  const [error, setError] = useState("");
  const [accountFilter, setAccountFilter] = useState<number | "all">();
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState<Awaited<ReturnType<ReturnType<typeof getErpApi>["getCashView"]>>["transactions"][number] | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getErpApi().getCashView(accountFilter)
      .then((result) => { if (active) setData(result); })
      .catch((cause: unknown) => { if (active) setError(getErrorMessage(cause)); });
    return () => { active = false; };
  }, [accountFilter, refreshKey]);

  const savePayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    const values = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await getErpApi().updateTransaction("payment", editing.id, {
        date: String(values.get("date") ?? ""),
        reference: String(values.get("reference") ?? ""),
        notes: String(values.get("notes") ?? ""),
        amount: Number(values.get("amount")),
        paymentMethodId: Number(values.get("paymentMethod")),
        direction: String(values.get("direction")) as "in" | "out",
        partyName: String(values.get("partyName") ?? ""),
      });
      setEditing(null);
      setRefreshKey((value) => value + 1);
      notifyActionAlert({ type: "update", title: "Payment updated", message: "The account transaction was updated." });
    } catch (cause) {
      setError(getErrorMessage(cause));
      notifyActionAlert({ type: "error", title: "Could not update payment", message: getErrorMessage(cause) });
    } finally { setSaving(false); }
  };

  const deletePayment = async (transactionId: number) => {
    if (!window.confirm("Delete this payment entry? Account balances will be recalculated.")) return;
    try {
      await getErpApi().deleteTransaction("payment", transactionId);
      setRefreshKey((value) => value + 1);
      notifyActionAlert({ type: "delete", title: "Payment deleted", message: "Account balances have been recalculated." });
    } catch (cause) {
      setError(getErrorMessage(cause));
      notifyActionAlert({ type: "error", title: "Could not delete payment", message: getErrorMessage(cause) });
    }
  };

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
              <thead><tr><th scope="col">Date</th><th scope="col">Account</th><th scope="col">Details</th><th scope="col">Money in</th><th scope="col">Money out</th><th scope="col">Reference</th>{hasEntryActions && <th scope="col">Actions</th>}</tr></thead>
              <tbody>
                {data?.transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>{transaction.date}</td><td>{transaction.payment_method}</td><td>{transaction.details || transaction.payment_method}</td>
                    <td>{transaction.direction === "in" ? money(transaction.amount) : "—"}</td>
                    <td>{transaction.direction === "out" ? money(transaction.amount) : "—"}</td><td>{transaction.reference || "—"}</td>
                    {hasEntryActions && <td className="transaction-actions-cell">{transaction.isStandalone ? <>{permissions.canEditEntry && <button className="secondary-button" onClick={() => setEditing(transaction)} type="button">Edit</button>}{permissions.canDeleteEntry && <button className="user-delete-button" onClick={() => void deletePayment(transaction.id)} type="button">Delete</button>}</> : <span className="cash-only-badge">Linked entry</span>}</td>}
                  </tr>
                ))}
                {data && data.transactions.length === 0 && (
                  <tr><td className="cash-empty-cell" colSpan={hasEntryActions ? 7 : 6}><span className="cash-empty-icon" aria-hidden="true">৳</span><strong>No account transactions yet</strong><span>Payment entries for this account will appear here.</span><Link href="/payment">Record your first payment</Link></td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="cash-data-notice">{data ? `Balances are filtered by ${data.selectedAccountName}.` : "Loading account transactions…"}</p>
        </section>
        {editing && (
          <EditModal labelledBy="cash-edit-title" onDismiss={() => setEditing(null)}>
              <div className="panel-heading"><div><h2 id="cash-edit-title">Edit payment</h2><p>{money(editing.amount)} · {editing.payment_method}</p></div><button className="secondary-button" onClick={() => setEditing(null)} type="button">Close</button></div>
              <form className="import-fields-grid" onSubmit={savePayment}>
                <label className="import-field"><span>Date</span><input defaultValue={editing.date} name="date" required type="date" /></label>
                <label className="import-field"><span>Amount</span><input defaultValue={editing.amount} min="0.01" name="amount" required step="0.01" type="number" /></label>
                <label className="import-field"><span>Direction</span><select defaultValue={editing.direction} name="direction"><option value="in">Money received</option><option value="out">Money paid</option></select></label>
                <label className="import-field"><span>Account</span><select defaultValue={editing.paymentMethodId} name="paymentMethod" required>{(data?.accounts ?? []).map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
                <label className="import-field import-field-full"><span>Customer / supplier</span><input defaultValue={editing.details} maxLength={150} name="partyName" required /></label>
                <label className="import-field import-field-full"><span>Reference</span><input defaultValue={editing.reference} maxLength={150} name="reference" /></label>
                <label className="import-field import-field-full"><span>Notes</span><textarea defaultValue={editing.notes} maxLength={2000} name="notes" rows={3} /></label>
                <div className="user-profile-actions import-field-full"><button className="secondary-button" onClick={() => setEditing(null)} type="button">Cancel</button><button className="primary-button" disabled={saving} type="submit">{saving ? "Saving…" : "Save changes"}</button></div>
              </form>
          </EditModal>
        )}
      </main>
    </div>
  );
}
