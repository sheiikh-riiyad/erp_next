"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getErpApi, getErrorMessage } from "../../lib/erp-api";
import { notifyActionAlert } from "../../components/action-alert";
import type { EmployeeLedgerData } from "../../types/erp-api";
import TodayDateInput from "../../import-paddy/today-date-input";

type PaymentMethod = { id: number; name: string };

const money = (amount: number) => `৳ ${Math.abs(amount).toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function EmployeeSalaryLedger({ employeeId }: { employeeId: number }) {
  const [ledger, setLedger] = useState<EmployeeLedgerData | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    const [employeeLedger, lists] = await Promise.all([
      getErpApi().getEmployeeLedger(employeeId),
      getErpApi().getBusinessLists(),
    ]);
    setLedger(employeeLedger);
    setPaymentMethods(lists.paymentMethods);
  }, [employeeId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      getErpApi().getEmployeeLedger(employeeId),
      getErpApi().getBusinessLists(),
    ])
      .then(([employeeLedger, lists]) => {
        if (!active) return;
        setLedger(employeeLedger);
        setPaymentMethods(lists.paymentMethods);
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [employeeId]);

  const recordSalaryPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      await getErpApi().createEmployeeSalaryPayment({
        employeeId,
        amount: Number(values.get("amount")),
        paymentMethodId: Number(values.get("paymentMethod")),
        paymentDate: String(values.get("paymentDate") ?? ""),
        reference: String(values.get("reference") ?? ""),
        notes: String(values.get("notes") ?? ""),
      });
      await loadData();
      setPaymentOpen(false);
      notifyActionAlert({ type: "create", title: "Salary payment saved", message: "The payment has been added to the employee ledger." });
    } catch (cause) {
      setError(getErrorMessage(cause));
      notifyActionAlert({ type: "error", title: "Could not save salary payment", message: getErrorMessage(cause) });
    } finally {
      setSaving(false);
    }
  };

  const paidTotal = ledger?.entries.reduce((sum, entry) => sum + entry.paymentAmount, 0) ?? 0;
  const balance = ledger?.balance ?? 0;
  const balanceLabel = balance > 0
    ? "Salary owed"
    : balance < 0
      ? "Advance paid"
      : "Salary settled";

  return (
    <div className="import-shell">
      <main className="import-content company-list-page">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link><span aria-hidden="true">/</span>
          <Link href="/hr">HR</Link><span aria-hidden="true">/</span>
          <span>{ledger?.employee.name ?? "Employee ledger"}</span>
        </nav>
        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">♙</span>
            <div>
              <p className="import-eyebrow">EMPLOYEE SALARY LEDGER</p>
              <h1>{ledger?.employee.name ?? (loading ? "Loading employee…" : "Employee ledger")}</h1>
              <p className="import-subtitle">
                {ledger
                  ? [ledger.employee.role, ledger.employee.phone, ledger.employee.email, ledger.employee.address].filter(Boolean).join(" · ")
                  : "Monthly salary accrues from the employee start date."}
              </p>
            </div>
          </div>
          <button className="primary-button transaction-add-button" disabled={!ledger || saving} onClick={() => setPaymentOpen((open) => !open)} type="button">
            <span aria-hidden="true">+</span>
            Record salary payment
          </button>
        </div>

        {error && <p className="company-list-error" role="alert">{error}</p>}

        {ledger && (
          <>
            <div className="supplier-ledger-summary">
              <article className="summary-card">
                <div className="card-topline"><span>Monthly salary</span><span className="metric-icon metric-icon-1">৳</span></div>
                <p className="metric-value">{money(ledger.employee.monthlySalary)}</p>
                <p className="metric-detail">Start date: {ledger.employee.startDate}</p>
              </article>
              <article className="summary-card">
                <div className="card-topline"><span>Salary accrued</span><span className="metric-icon metric-icon-2">+</span></div>
                <p className="metric-value">{money(ledger.salaryAccrued)}</p>
                <p className="metric-detail">Monthly salary entries from the start date</p>
              </article>
              <article className="summary-card">
                <div className="card-topline"><span>Paid to employee</span><span className="metric-icon metric-icon-3">−</span></div>
                <p className="metric-value">{money(paidTotal)}</p>
                <p className="metric-detail">Salary payments from company accounts</p>
              </article>
              <article className="summary-card">
                <div className="card-topline"><span>{balanceLabel}</span><span className="metric-icon metric-icon-4">…</span></div>
                <p className="metric-value">{money(balance)}</p>
                <p className="metric-detail">{balance < 0 ? "Employee has an advance." : balance > 0 ? "Remaining amount due to the employee." : "No salary currently due."}</p>
              </article>
            </div>

            {paymentOpen && (
              <section className="import-form-card hr-form-card employee-salary-payment" aria-labelledby="salary-payment-heading">
                <div className="form-section-heading">
                  <span className="section-number">+</span>
                  <div><h2 id="salary-payment-heading">Record salary payment</h2><p>This payment will also be recorded as cash out in the selected account.</p></div>
                </div>
                <form className="import-fields-grid" onSubmit={recordSalaryPayment}>
                  <label className="import-field">
                    <span>Amount <span className="required-mark">*</span></span>
                    <div className="input-with-prefix"><span>৳</span><input min="0.01" name="amount" required step="0.01" type="number" /></div>
                  </label>
                  <label className="import-field">
                    <span>Payment method <span className="required-mark">*</span></span>
                    <select defaultValue="" name="paymentMethod" required>
                      <option value="">Select account</option>
                      {paymentMethods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
                    </select>
                  </label>
                  <label className="import-field">
                    <span>Payment date <span className="required-mark">*</span></span>
                    <TodayDateInput name="paymentDate" />
                  </label>
                  <label className="import-field">
                    <span>Reference <span className="optional-label">Optional</span></span>
                    <input name="reference" placeholder="Receipt or transaction ID" />
                  </label>
                  <label className="import-field import-field-full">
                    <span>Notes <span className="optional-label">Optional</span></span>
                    <textarea name="notes" rows={2} />
                  </label>
                  <div className="hr-form-actions import-field-full">
                    <button className="secondary-button" disabled={saving} onClick={() => setPaymentOpen(false)} type="button">Cancel</button>
                    <button className="primary-button" disabled={saving || paymentMethods.length === 0} type="submit">{saving ? "Saving…" : "Save payment"}</button>
                  </div>
                </form>
              </section>
            )}

            <section className="panel company-list-panel" aria-labelledby="employee-ledger-heading">
              <div className="panel-heading">
                <div><h2 id="employee-ledger-heading">Salary ledger</h2><p>Salary is accrued monthly on the employee&apos;s start-date day.</p></div>
                <span className="cash-only-badge">{ledger.entries.length} entries</span>
              </div>
              <div className="cash-table-wrap">
                <table className="cash-table hr-table supplier-ledger-table">
                  <thead><tr>
                    <th scope="col">Date</th><th scope="col">Entry</th><th scope="col">Details</th>
                    <th scope="col">Reference</th><th scope="col">Salary accrued</th>
                    <th scope="col">Payment</th><th scope="col">Balance</th>
                  </tr></thead>
                  <tbody>
                    {ledger.entries.map((entry, index) => (
                      <tr key={`${entry.type}-${entry.date}-${index}`}>
                        <td>{entry.date}</td><td>{entry.type}</td><td>{entry.details}</td>
                        <td>{entry.reference || "—"}</td>
                        <td>{entry.salaryAmount ? money(entry.salaryAmount) : "—"}</td>
                        <td>{entry.paymentAmount ? money(entry.paymentAmount) : "—"}</td>
                        <td>{money(entry.balance)}</td>
                      </tr>
                    ))}
                    {ledger.entries.length === 0 && (
                      <tr><td className="cash-empty-cell" colSpan={7}>
                        <span className="cash-empty-icon" aria-hidden="true">৳</span>
                        <strong>No salary entries yet</strong>
                        <span>Monthly salary entries will appear after the employee&apos;s start date.</span>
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
