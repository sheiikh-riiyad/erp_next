"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import { useErpBusinessLists } from "../lib/use-erp-business-lists";
import TodayDateInput from "../import-paddy/today-date-input";
import ActionFeedback from "../components/action-feedback";
import { notifyActionAlert } from "../components/action-alert";

type PaymentDirection = "received" | "paid" | "";

const paymentDirections = [
  { value: "received", label: "Money received" },
  { value: "paid", label: "Money paid" },
] as const;

const money = (amount: number) => `৳ ${amount.toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function PaymentEntryForm() {
  const { lists, error: listsError } = useErpBusinessLists();
  const [direction, setDirection] = useState<PaymentDirection>("");
  const [party, setParty] = useState("");
  const [amount, setAmount] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const parsedAmount = Number(amount);
  const totalAmount =
    amount !== "" && Number.isFinite(parsedAmount) && parsedAmount >= 0
      ? parsedAmount
      : 0;
  const selectedDirection = paymentDirections.find((option) => option.value === direction);
  const partyLabel = direction === "received"
    ? "Customer / payer"
    : direction === "paid"
      ? "Supplier / recipient"
      : "Customer / supplier";

  const savePayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      if (direction !== "received" && direction !== "paid") throw new Error("Select the payment type.");
      const payment = await getErpApi().createPayment({
        direction,
        partyName: party,
        amount: Number(values.get("amount")),
        paymentMethodId: Number(values.get("paymentMethod")),
        paymentDate: String(values.get("paymentDate") ?? ""),
        reference: String(values.get("reference") ?? ""),
        notes: String(values.get("notes") ?? ""),
      });
      form.reset();
      setDirection("");
      setParty("");
      setAmount("");
      setSaveSuccess(`${selectedDirection?.label ?? "Payment"} of ${money(Number(values.get("amount")))} for ${String(values.get("party") ?? "")} was recorded (reference #${payment.id}). The form is clear and ready for another payment.`);
    } catch (error) {
      setSaveError(getErrorMessage(error));
      notifyActionAlert({ type: "error", title: "Could not save payment", message: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="import-shell">
      <main className="import-content">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <span>Payment</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">৳</span>
            <div>
              <p className="import-eyebrow">CASH FLOW</p>
              <h1>Record Payment</h1>
              <p className="import-subtitle">Record money received from customers or paid to suppliers.</p>
            </div>
          </div>
          <span className="entry-status"><span /> New payment</span>
        </div>

        <form
          className="expense-form-layout"
          onChange={() => {
            setSaveError("");
            setSaveSuccess("");
          }}
          onSubmit={savePayment}
        >
          <div className="expense-form-main">
            {(listsError || saveError) && <p className="company-logo-error import-field-full" role="alert">{saveError || listsError}</p>}
            {saveSuccess && (
              <ActionFeedback
                href="/cash-view"
                hrefLabel="View cash accounts"
                message={saveSuccess}
                onDismiss={() => setSaveSuccess("")}
                title="Payment recorded"
              />
            )}
            <section className="import-form-card" aria-labelledby="payment-details-heading">
              <div className="form-section-heading">
                <span className="section-number">01</span>
                <div>
                  <h2 id="payment-details-heading">Payment details</h2>
                  <p>Choose the direction, then add the party and payment information.</p>
                </div>
              </div>

              <div className="import-fields-grid">
                <label className="import-field">
                  <span>Payment type <span className="required-mark">*</span></span>
                  <select
                    name="direction"
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === "" || value === "received" || value === "paid") {
                        setDirection(value);
                      }
                    }}
                    required
                    value={direction}
                  >
                    <option value="">Select payment type</option>
                    {paymentDirections.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>

                <label className="import-field">
                  <span>{partyLabel} <span className="required-mark">*</span></span>
                  <select
                    disabled={!direction || !lists}
                    name="party"
                    onChange={(event) => setParty(event.target.value)}
                    required
                    value={party}
                  >
                    <option value="">{direction ? "Select a supplier" : "Select payment type first"}</option>
                    {(lists?.suppliers ?? []).map((supplier) => (
                      <option key={supplier.id} value={supplier.name}>{supplier.name}</option>
                    ))}
                  </select>
                </label>

                <label className="import-field">
                  <span>Amount <span className="required-mark">*</span></span>
                  <div className="input-with-prefix">
                    <span>৳</span>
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

                <label className="import-field">
                  <span>Payment method <span className="required-mark">*</span></span>
                  <select defaultValue="" name="paymentMethod" required>
                    <option value="">Select method</option>
                    {(lists?.paymentMethods ?? []).map((option) => (
                      <option key={option.id} value={option.id}>{option.name}</option>
                    ))}
                  </select>
                </label>

                <label className="import-field">
                  <span>Payment date <span className="required-mark">*</span></span>
                  <TodayDateInput name="paymentDate" />
                </label>

                <label className="import-field">
                  <span>Reference number <span className="optional-label">Optional</span></span>
                  <input name="reference" placeholder="e.g. receipt or transaction ID" />
                </label>

                <label className="import-field import-field-full">
                  <span>Notes <span className="optional-label">Optional</span></span>
                  <textarea name="notes" placeholder="Add any useful details about this payment" rows={3} />
                </label>
              </div>
            </section>

            <div className="import-form-actions">
              <Link className="secondary-button" href="/">Cancel</Link>
              <div className="save-action-group">
                <div className="save-action-buttons">
                  <button className="primary-button" disabled={saving || !lists} type="submit">{saving ? "Saving…" : "Save payment"}</button>
                </div>
                <span>Payment details are saved to this computer.</span>
              </div>
            </div>
          </div>

          <aside className="import-summary expense-summary" aria-labelledby="payment-summary-heading">
            <div className="summary-card-heading">
              <span className="summary-heading-icon" aria-hidden="true">৳</span>
              <div>
                <h2 id="payment-summary-heading">Payment summary</h2>
                <p>Review the payment before recording it.</p>
              </div>
            </div>
            <div className="expense-total">
              <span>{direction === "paid" ? "Amount paid" : "Amount received"}</span>
              <strong>{money(totalAmount)}</strong>
            </div>
            <div className="expense-summary-detail">
              <span>Payment type</span>
              <strong>{selectedDirection?.label ?? "Not selected"}</strong>
            </div>
            <div className="expense-summary-detail">
              <span>{partyLabel}</span>
              <strong>{party.trim() || "Not entered"}</strong>
            </div>
          </aside>
        </form>
      </main>
    </div>
  );
}
