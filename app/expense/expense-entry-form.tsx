"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import { useErpBusinessLists } from "../lib/use-erp-business-lists";
import TodayDateInput from "../import-paddy/today-date-input";
import ActionFeedback from "../components/action-feedback";
import { notifyActionAlert } from "../components/action-alert";

const money = (amount: number) => `৳ ${amount.toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function ExpenseEntryForm({ embedded = false }: { embedded?: boolean }) {
  const { lists, error: listsError } = useErpBusinessLists();
  const [category, setCategory] = useState("");
  const [reason, setReason] = useState("");
  const [cost, setCost] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const parsedCost = Number(cost);
  const totalCost = cost !== "" && Number.isFinite(parsedCost) && parsedCost >= 0
    ? parsedCost
    : 0;
  const selectedCategory = lists?.expenseCategories.find((item) => String(item.id) === category);

  const saveExpense = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      const expense = await getErpApi().createExpense({
        reasonId: Number(values.get("reason")),
        expenseDate: String(values.get("expenseDate") ?? ""),
        amount: Number(values.get("cost")),
        paymentMethodId: Number(values.get("paymentMethod")),
        reference: String(values.get("reference") ?? ""),
        notes: String(values.get("notes") ?? ""),
      });
      form.reset();
      setCategory("");
      setReason("");
      setCost("");
      setSaveSuccess(`Expense #${expense.id} recorded. Amount: ${money(expense.total)}. The form is clear and ready for another expense.`);
    } catch (error) {
      setSaveError(getErrorMessage(error));
      notifyActionAlert({ type: "error", title: "Could not save expense", message: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={embedded ? "outgoing-embedded-form" : "import-shell"}>
      <main className={embedded ? "outgoing-embedded-main" : "import-content"}>
        {!embedded && (
          <>
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <span>Add Expense</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">−</span>
            <div>
              <p className="import-eyebrow">EXPENSES</p>
              <h1>Add Expense</h1>
              <p className="import-subtitle">Record a business expense and how it was paid.</p>
            </div>
          </div>
          <span className="entry-status"><span /> New expense</span>
        </div>
          </>
        )}

        <form
          className="expense-form-layout"
          onChange={() => {
            setSaveError("");
            setSaveSuccess("");
          }}
          onSubmit={saveExpense}
        >
          <div className="expense-form-main">
            {(listsError || saveError) && <p className="company-logo-error import-field-full" role="alert">{saveError || listsError}</p>}
            {saveSuccess && (
              <ActionFeedback
                dismissLabel="Add another expense"
                href="/expense/records"
                hrefLabel="View expense records"
                message={saveSuccess}
                onDismiss={() => setSaveSuccess("")}
                title="Expense saved"
              />
            )}
            <section className="import-form-card" aria-labelledby="expense-details-heading">
              <div className="form-section-heading">
                <span className="section-number">01</span>
                <div>
                  <h2 id="expense-details-heading">Expense details</h2>
                  <p>Select a category and reason, then enter the cost and payment method.</p>
                </div>
              </div>

              <div className="import-fields-grid">
                <label className="import-field">
                  <span>Expense category <span className="required-mark">*</span></span>
                  <select
                    name="category"
                    onChange={(event) => {
                      const value = event.target.value;
                      setCategory(value);
                      setReason("");
                    }}
                    required
                    value={category}
                  >
                    <option value="">Select a category</option>
                    {(lists?.expenseCategories ?? []).map((option) => (
                      <option key={option.id} value={option.id}>{option.name}</option>
                    ))}
                  </select>
                </label>

                <label className="import-field">
                  <span>Reason for expense <span className="required-mark">*</span></span>
                  <select
                    disabled={!category}
                    name="reason"
                    onChange={(event) => setReason(event.target.value)}
                    required
                    value={reason}
                  >
                    <option value="">
                      {category ? "Select a reason" : "Select a category first"}
                    </option>
                    {(selectedCategory?.reasons ?? []).map((expenseReason) => (
                      <option key={expenseReason.id} value={expenseReason.id}>{expenseReason.name}</option>
                    ))}
                  </select>
                </label>

                <label className="import-field">
                  <span>Cost <span className="required-mark">*</span></span>
                  <div className="input-with-prefix">
                    <span>৳</span>
                    <input
                      min="0.01"
                      name="cost"
                      onChange={(event) => setCost(event.target.value)}
                      placeholder="0.00"
                      required
                      step="0.01"
                      type="number"
                      value={cost}
                    />
                  </div>
                </label>

                <label className="import-field">
                  <span>Payment method <span className="required-mark">*</span></span>
                  <select defaultValue="" name="paymentMethod" required>
                    <option value="">Select method</option>
                    {(lists?.paymentMethods ?? []).map((method) => (
                      <option key={method.id} value={method.id}>{method.name}</option>
                    ))}
                  </select>
                </label>

                <label className="import-field">
                  <span>Expense date <span className="required-mark">*</span></span>
                  <TodayDateInput name="expenseDate" />
                </label>

                <label className="import-field">
                  <span>Reference number <span className="optional-label">Optional</span></span>
                  <input name="reference" placeholder="e.g. receipt number" />
                </label>

                <label className="import-field import-field-full">
                  <span>Notes <span className="optional-label">Optional</span></span>
                  <textarea name="notes" placeholder="Add any useful details about this expense" rows={3} />
                </label>
              </div>
            </section>

            <div className="import-form-actions">
              <Link className="secondary-button" href="/">Cancel</Link>
              <div className="save-action-group">
                <div className="save-action-buttons">
                  <button className="primary-button" disabled={saving || !lists} type="submit">{saving ? "Saving…" : "Save expense"}</button>
                </div>
                <span>Expense details are saved to this computer.</span>
              </div>
            </div>
          </div>

          <aside className="import-summary expense-summary" aria-labelledby="expense-summary-heading">
            <div className="summary-card-heading">
              <span className="summary-heading-icon" aria-hidden="true">৳</span>
              <div>
                <h2 id="expense-summary-heading">Expense summary</h2>
                <p>Review the expense before recording it.</p>
              </div>
            </div>
            <div className="expense-total">
              <span>Total cost</span>
              <strong>{money(totalCost)}</strong>
            </div>
            <div className="expense-summary-detail">
              <span>Category</span>
              <strong>
                {selectedCategory?.name ?? "Not selected"}
              </strong>
            </div>
            <div className="expense-summary-detail">
              <span>Reason</span>
              <strong>{selectedCategory?.reasons.find((item) => String(item.id) === reason)?.name ?? "Not selected"}</strong>
            </div>
          </aside>
        </form>
      </main>
    </div>
  );
}
