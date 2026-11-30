"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import type { EmployeeDutyEntry } from "../types/erp-api";
import TodayDateInput from "../import-paddy/today-date-input";
import ActionFeedback from "../components/action-feedback";
import { notifyActionAlert } from "../components/action-alert";

type PaymentMethod = { id: number; name: string };

const money = (amount: number) => `à§³ ${amount.toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function SalaryPaymentForm() {
  const [employees, setEmployees] = useState<EmployeeDutyEntry[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [amount, setAmount] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getErpApi().listEmployees(), getErpApi().getBusinessLists()])
      .then(([employeeRows, lists]) => {
        if (!active) return;
        setEmployees(employeeRows.filter((employee) => employee.status === "active"));
        setPaymentMethods(lists.paymentMethods);
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const saveSalaryPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payment = await getErpApi().createEmployeeSalaryPayment({
        employeeId: Number(values.get("employee")),
        amount: Number(values.get("amount")),
        paymentMethodId: Number(values.get("paymentMethod")),
        paymentDate: String(values.get("paymentDate") ?? ""),
        reference: String(values.get("reference") ?? ""),
        notes: String(values.get("notes") ?? ""),
      });
      const employeeName = employees.find((employee) => employee.id === Number(values.get("employee")))?.name;
      const confirmation = `Salary payment #${payment.id}${employeeName ? ` for ${employeeName}` : ""} recorded (${money(Number(values.get("amount")))}). The form is clear and ready for another salary payment.`;
      setSuccess(confirmation);
      setAmount("");
      form.reset();
    } catch (cause) {
      setError(getErrorMessage(cause));
      notifyActionAlert({ type: "error", title: "Could not save salary payment", message: getErrorMessage(cause) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="import-form-card outgoing-salary-card" aria-labelledby="salary-payment-heading">
      <div className="form-section-heading">
        <span className="section-number">03</span>
        <div>
          <h2 id="salary-payment-heading">Salary payment</h2>
          <p>Pay an active employee and record the payment against an account.</p>
        </div>
      </div>

      {error && <p className="company-logo-error" role="alert">{error}</p>}
      {success && (
        <ActionFeedback
          href="/hr"
          hrefLabel="View employee salary ledgers"
          message={success}
          onDismiss={() => setSuccess("")}
          title="Salary payment saved"
        />
      )}

      {employees.length === 0 && !loading ? (
        <div className="outgoing-empty-state">
          <p>No active employees are available for salary payments.</p>
          <Link className="secondary-button" href="/hr">Open HR</Link>
        </div>
      ) : (
        <form
          className="import-fields-grid outgoing-salary-fields"
          onChange={() => {
            setError("");
            setSuccess("");
          }}
          onSubmit={saveSalaryPayment}
        >
          <label className="import-field outgoing-salary-wide">
            <span>Employee <span className="required-mark">*</span></span>
            <select defaultValue="" disabled={loading} name="employee" required>
              <option value="">{loading ? "Loading employees…" : "Select employee"}</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>{employee.name}</option>
              ))}
            </select>
          </label>
          <label className="import-field outgoing-salary-narrow">
            <span>Amount paid <span className="required-mark">*</span></span>
            <div className="input-with-prefix">
              <span>à§³</span>
              <input
                min="0.01"
                name="amount"
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                required
                step="0.01"
                type="number"
                value={amount}
              />
            </div>
          </label>
          <label className="import-field outgoing-salary-wide">
            <span>Payment account <span className="required-mark">*</span></span>
            <select defaultValue="" disabled={loading} name="paymentMethod" required>
              <option value="">Select account</option>
              {paymentMethods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
            </select>
          </label>
          <label className="import-field outgoing-salary-narrow">
            <span>Payment date <span className="required-mark">*</span></span>
            <TodayDateInput name="paymentDate" />
          </label>
          <label className="import-field outgoing-salary-wide">
            <span>Reference <span className="optional-label">Optional</span></span>
            <input name="reference" placeholder="Receipt or transaction ID" />
          </label>
          <label className="import-field import-field-full">
            <span>Notes <span className="optional-label">Optional</span></span>
            <textarea name="notes" placeholder="Add notes about this salary payment" rows={2} />
          </label>
          <div className="import-field-full user-profile-actions outgoing-salary-actions">
            <button className="primary-button" disabled={saving || loading || employees.length === 0 || paymentMethods.length === 0} type="submit">
              {saving ? "Saving…" : "Record salary payment"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
