"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import { useErpBusinessLists } from "../lib/use-erp-business-lists";
import TodayDateInput from "./today-date-input";
import PackageBreakdown from "./package-breakdown";
import PaddyQuantityFields from "./paddy-quantity-fields";
import ActionFeedback from "../components/action-feedback";
import { notifyActionAlert } from "../components/action-alert";

export default function PaddyEntryForm() {
  const { lists, error: listsError } = useErpBusinessLists();
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const saveEntry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      const packages: Array<{ category: string; quantity: number }> = [];
      for (const [key, value] of values.entries()) {
        const match = /^packages\[(\d+)\]\[category\]$/.exec(key);
        if (!match || typeof value !== "string") continue;
        const quantity = values.get(`packages[${match[1]}][quantity]`);
        packages.push({ category: value, quantity: Number(quantity) });
      }

      const supplierId = Number(values.get("supplier"));
      const variety = String(values.get("variety") ?? "").trim();
      const entry = await getErpApi().createPaddyEntry({
        supplierId,
        purchaseDate: String(values.get("purchaseDate") ?? ""),
        reference: String(values.get("reference") ?? ""),
        variety: String(values.get("variety") ?? ""),
        quantity: Number(values.get("quantity")),
        unit: String(values.get("unit") ?? ""),
        rate: Number(values.get("rate")),
        amountReceived: values.get("amountReceived") ? Number(values.get("amountReceived")) : "",
        paymentMethodId: values.get("paymentMethod") ? Number(values.get("paymentMethod")) : undefined,
        notes: String(values.get("notes") ?? ""),
        packages,
      });
      form.reset();
      setFormKey((key) => key + 1);
      const supplierName = lists?.suppliers.find((supplier) => supplier.id === supplierId)?.name ?? "supplier";
      setSaveSuccess(`Paddy import #${entry.id} for ${supplierName} (${variety}) was recorded. The form is clear and ready for another import.`);
    } catch (error) {
      setSaveError(getErrorMessage(error));
      notifyActionAlert({ type: "error", title: "Could not save paddy import", message: getErrorMessage(error) });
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
          <span>Import Paddy</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">↓</span>
            <div>
              <p className="import-eyebrow">INVENTORY</p>
              <h1>Import Paddy</h1>
              <p className="import-subtitle">Record paddy received for crushing and payments received from the supplier.</p>
            </div>
          </div>
          <span className="entry-status"><span /> New entry</span>
        </div>

        <form
          className="import-form-layout"
          onChange={() => {
            setSaveError("");
            setSaveSuccess("");
          }}
          onSubmit={saveEntry}
        >
          <div className="import-form-main">
            {(listsError || saveError) && <p className="company-logo-error import-field-full" role="alert">{saveError || listsError}</p>}
            {saveSuccess && (
              <ActionFeedback
                href="/import-paddy/records"
                hrefLabel="View import records"
                message={saveSuccess}
                onDismiss={() => setSaveSuccess("")}
                title="Paddy import saved"
              />
            )}
            <section className="import-form-card" aria-labelledby="supplier-heading">
              <div className="form-section-heading">
                <span className="section-number">01</span>
                <div><h2 id="supplier-heading">Supplier &amp; reference</h2><p>Which supplier is this paddy crushing service for?</p></div>
              </div>
              <div className="import-fields-grid">
                <label className="import-field">
                  <span>Supplier name <span className="required-mark">*</span></span>
                  <select defaultValue="" name="supplier" required>
                    <option disabled value="">Select a supplier</option>
                    {(lists?.suppliers ?? []).map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                    ))}
                  </select>
                </label>
                <label className="import-field">
                  <span>Purchase date <span className="required-mark">*</span></span>
                  <TodayDateInput key={formKey} />
                </label>
                <label className="import-field import-field-full">
                  <span>Invoice / reference number <span className="optional-label">Optional</span></span>
                  <input name="reference" placeholder="e.g. invoice or delivery reference" />
                </label>
              </div>
            </section>

            <section className="import-form-card" aria-labelledby="paddy-heading">
              <div className="form-section-heading">
                <span className="section-number">02</span>
                <div><h2 id="paddy-heading">Paddy details</h2><p>Record the paddy received for crushing.</p></div>
              </div>
              <div className="import-fields-grid paddy-fields-grid">
                <label className="import-field import-field-full">
                  <span>Variety / grade <span className="required-mark">*</span></span>
                  <input name="variety" placeholder="Enter paddy variety or grade" required />
                </label>
                <PackageBreakdown key={`packages-${formKey}`} />
                <PaddyQuantityFields key={`quantity-${formKey}`} />
              </div>
            </section>

            <section className="import-form-card" aria-labelledby="payment-heading">
              <div className="form-section-heading">
                <span className="section-number">03</span>
                <div><h2 id="payment-heading">Payment &amp; notes</h2><p>Record money received from the supplier.</p></div>
              </div>
              <div className="import-fields-grid">
                <label className="import-field">
                  <span>Amount received <span className="optional-label">Optional</span></span>
                  <div className="input-with-prefix"><span>৳</span><input min="0" name="amountReceived" placeholder="0.00" step="0.01" type="number" /></div>
                </label>
                <label className="import-field">
                  <span>Received via</span>
                  <select defaultValue="" name="paymentMethod">
                    <option value="">Select method</option>
                    {(lists?.paymentMethods ?? []).map((method) => (
                      <option key={method.id} value={method.id}>{method.name}</option>
                    ))}
                  </select>
                </label>
                <label className="import-field import-field-full">
                  <span>Notes <span className="optional-label">Optional</span></span>
                  <textarea name="notes" placeholder="Add any useful details about this delivery" rows={3} />
                </label>
              </div>
            </section>

            <div className="import-form-actions">
              <Link className="secondary-button" href="/">Cancel</Link>
              <div className="save-action-group">
                <div className="save-action-buttons">
                  <button className="primary-button" disabled={saving || !lists} type="submit">{saving ? "Saving…" : "Save import"}</button>
                </div>
                <span>Paddy entries are saved to this computer.</span>
              </div>
            </div>
          </div>

          <aside className="import-summary" aria-labelledby="summary-heading">
            <div className="summary-card-heading">
              <span className="summary-heading-icon" aria-hidden="true">▤</span>
              <div><h2 id="summary-heading">Import summary</h2><p>Review the key details.</p></div>
            </div>
            <div className="summary-placeholder">
              <span className="summary-placeholder-icon" aria-hidden="true">＋</span>
              <strong>Review your entry</strong>
              <span>The supplier, crushing details, and any payment received will be saved with this entry.</span>
            </div>
            <div className="summary-help"><span aria-hidden="true">✓</span><p>Review supplier, quantity, and payment details before recording an import.</p></div>
          </aside>
        </form>
      </main>
    </div>
  );
}
