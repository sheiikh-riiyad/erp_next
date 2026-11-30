"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import { useErpBusinessLists } from "../lib/use-erp-business-lists";
import TodayDateInput from "../import-paddy/today-date-input";
import ActionFeedback from "../components/action-feedback";
import { notifyActionAlert } from "../components/action-alert";

type PurchaseLine = {
  id: number;
  product: string;
  unitCost: string;
  quantity: string;
  description: string;
};

const money = (amount: number) => `৳ ${amount.toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function PurchaseEntryForm({ embedded = false }: { embedded?: boolean }) {
  const [lines, setLines] = useState<PurchaseLine[]>([
    { id: 0, product: "", unitCost: "", quantity: "1", description: "" },
  ]);
  const [nextId, setNextId] = useState(1);
  const { lists, error: listsError } = useErpBusinessLists();
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [amountPaid, setAmountPaid] = useState("");
  const [saveConfirmation, setSaveConfirmation] = useState("");
  const [saved, setSaved] = useState(false);

  const updateLine = (id: number, patch: Partial<PurchaseLine>) => {
    setLines((currentLines) =>
      currentLines.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    );
  };

  const addLine = () => {
    setLines((currentLines) => [
      ...currentLines,
      { id: nextId, product: "", unitCost: "", quantity: "1", description: "" },
    ]);
    setNextId((currentId) => currentId + 1);
  };

  const removeLine = (id: number) => {
    setLines((currentLines) => currentLines.filter((line) => line.id !== id));
  };

  const calculatedLines = lines.map((line) => {
    const quantity = Number(line.quantity);
    const unitCost = Number(line.unitCost);
    const total = Number.isFinite(quantity) && quantity > 0
      && Number.isFinite(unitCost) && unitCost >= 0
      ? unitCost * quantity
      : 0;

    return { ...line, total };
  });
  const grandTotal = calculatedLines.reduce((sum, line) => sum + line.total, 0);
  const paidAmount = amountPaid === "" || !Number.isFinite(Number(amountPaid))
    ? 0
    : Number(amountPaid);
  const amountDue = Math.max(0, grandTotal - paidAmount);

  const savePurchase = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const submitter = event.nativeEvent instanceof SubmitEvent ? event.nativeEvent.submitter : null;
    const addMore = submitter instanceof HTMLButtonElement && submitter.value === "add-more";
    const values = new FormData(form);
    setSaving(true);
    setSaveError("");
    try {
      const items = await Promise.all(lines.map(async (line, index) => {
        const files = values.getAll(`items[${index}][media]`).filter((value): value is File => value instanceof File && value.size > 0);
        const attachments = await Promise.all(files.map(async (file) => {
          if (file.size > 10 * 1024 * 1024) throw new Error(`${file.name} exceeds the 10 MB limit.`);
          const bytes = new Uint8Array(await file.arrayBuffer());
          let binary = "";
          for (let offset = 0; offset < bytes.length; offset += 0x8000) {
            binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
          }
          return { name: file.name, mimeType: file.type, dataBase64: btoa(binary) };
        }));
        return {
          productName: line.product,
          unitCost: Number(line.unitCost),
          quantity: Number(line.quantity),
          description: line.description,
          attachments,
        };
      }));
      const supplierName = String(values.get("supplier") ?? "").trim();
      const purchase = await getErpApi().createPurchase({
        supplierName,
        category: String(values.get("purchaseCategory") ?? ""),
        purchaseDate: String(values.get("purchaseDate") ?? ""),
        reference: String(values.get("reference") ?? ""),
        notes: String(values.get("notes") ?? ""),
        paymentMethodId: values.get("paymentMethod") ? Number(values.get("paymentMethod")) : undefined,
        amountPaid: values.get("amountPaid") ? Number(values.get("amountPaid")) : "",
        items,
      });
      const confirmation = `Purchase #${purchase.id} for ${supplierName} saved. Total: ${money(purchase.total)}, paid: ${money(purchase.amountPaid)}, remaining due: ${money(purchase.amountDue ?? amountDue)}. The form is clear and ready for another purchase.`;
      setSaveConfirmation(confirmation);
      form.reset();
      setLines([{ id: 0, product: "", unitCost: "", quantity: "1", description: "" }]);
      setNextId(1);
      setAmountPaid("");
      if (addMore) {
        setSaved(false);
      } else {
        setSaved(true);
      }
    } catch (error) {
      setSaveError(getErrorMessage(error));
      notifyActionAlert({ type: "error", title: "Could not save purchase", message: getErrorMessage(error) });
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
          <span>Add Purchase</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">↙</span>
            <div>
              <p className="import-eyebrow">PURCHASES</p>
              <h1>Add Purchase</h1>
              <p className="import-subtitle">Record purchased products and their costs.</p>
            </div>
          </div>
          <span className="entry-status"><span /> New purchase</span>
        </div>
          </>
        )}

        <form
          className="sales-form-layout"
          onChange={() => {
            setSaved(false);
            setSaveConfirmation("");
            setSaveError("");
          }}
          onSubmit={savePurchase}
        >
          {(listsError || saveError) && <p className="company-logo-error import-field-full" role="alert">{saveError || listsError}</p>}
          {saveConfirmation && (
            <ActionFeedback
              dismissLabel="Close message"
              href="/purchase/records"
              hrefLabel="View purchase records"
              message={saveConfirmation}
              onDismiss={() => setSaveConfirmation("")}
              title="Purchase saved"
            />
          )}
          <div className="sales-form-main">
            <section className="import-form-card" aria-labelledby="purchase-supplier-heading">
              <div className="form-section-heading">
                <span className="section-number">01</span>
                <div>
                  <h2 id="purchase-supplier-heading">Supplier &amp; reference</h2>
                  <p>Enter the supplier and purchase details.</p>
                </div>
              </div>
              <div className="import-fields-grid">
                <label className="import-field">
                  <span>Purchase category <span className="required-mark">*</span></span>
                  <select defaultValue="" name="purchaseCategory" required>
                    <option disabled value="">Select a category</option>
                    {(lists?.expenseCategories ?? []).map((category) => (
                      <option key={category.id} value={category.name}>{category.name}</option>
                    ))}
                  </select>
                </label>
                <label className="import-field">
                  <span>Supplier name <span className="required-mark">*</span></span>
                  <input
                    autoComplete="off"
                    list="purchase-supplier-suggestions"
                    name="supplier"
                    placeholder="Select or enter a supplier name"
                    required
                  />
                  <datalist id="purchase-supplier-suggestions">
                    {(lists?.suppliers ?? []).map((supplier) => (
                      <option key={supplier.id} value={supplier.name} />
                    ))}
                  </datalist>
                </label>
                <label className="import-field">
                  <span>Purchase date <span className="required-mark">*</span></span>
                  <TodayDateInput name="purchaseDate" />
                </label>
                <label className="import-field import-field-full">
                  <span>Invoice / reference number <span className="optional-label">Optional</span></span>
                  <input name="reference" placeholder="e.g. invoice or delivery number" />
                </label>
              </div>
            </section>

            <section className="import-form-card sales-items-card" aria-labelledby="purchase-items-heading">
              <div className="form-section-heading">
                <span className="section-number">02</span>
                <div>
                  <h2 id="purchase-items-heading">Products</h2>
                  <p>Enter the product name, unit cost, and quantity.</p>
                </div>
              </div>

              <div className="sale-lines">
                {calculatedLines.map((line, index) => (
                  <div className="sale-line" key={line.id}>
                    <div className="sale-line-heading">
                      <strong>Product {index + 1}</strong>
                      {lines.length > 1 && (
                        <button
                          aria-label={`Remove purchase item ${index + 1}`}
                          className="sale-remove-button"
                          onClick={() => removeLine(line.id)}
                          type="button"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="sale-line-fields">
                      <label className="import-field">
                        <span>Product <span className="required-mark">*</span></span>
                        <input
                          name={`items[${index}][product]`}
                          onChange={(event) => updateLine(line.id, { product: event.target.value })}
                          placeholder="Enter product name"
                          required
                          value={line.product}
                        />
                      </label>
                      <label className="import-field">
                        <span>Unit cost <span className="required-mark">*</span></span>
                        <div className="input-with-prefix">
                          <span>৳</span>
                          <input
                            aria-label={`Unit cost for purchase item ${index + 1}`}
                            name={`items[${index}][unitCost]`}
                            min="0"
                            onChange={(event) => updateLine(line.id, { unitCost: event.target.value })}
                            placeholder="0.00"
                            required
                            step="0.01"
                            type="number"
                            value={line.unitCost}
                          />
                        </div>
                      </label>
                      <label className="import-field">
                        <span>Quantity <span className="required-mark">*</span></span>
                        <input
                          min="0.01"
                          name={`items[${index}][quantity]`}
                          onChange={(event) => updateLine(line.id, { quantity: event.target.value })}
                          required
                          step="0.01"
                          type="number"
                          value={line.quantity}
                        />
                      </label>
                      <div className="sale-line-total">
                        <span>Line total</span>
                        <strong>{money(line.total)}</strong>
                      </div>
                    </div>
                    <div className="purchase-item-extra-fields">
                      <label className="import-field">
                        <span>Additional description <span className="optional-label">Optional</span></span>
                        <textarea
                          name={`items[${index}][description]`}
                          onChange={(event) => updateLine(line.id, { description: event.target.value })}
                          placeholder="Add product details"
                          rows={2}
                          value={line.description}
                        />
                      </label>
                      <label className="import-field">
                        <span>Media upload <span className="optional-label">Optional</span></span>
                        <input
                          accept="image/*,video/*,.pdf"
                          className="purchase-media-input"
                          multiple
                          name={`items[${index}][media]`}
                          type="file"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              <button className="package-add-button" onClick={addLine} type="button">
                <span aria-hidden="true">+</span>
                Add another product
              </button>
            </section>

            <section className="import-form-card" aria-labelledby="purchase-payment-heading">
              <div className="form-section-heading">
                <span className="section-number">03</span>
                <div>
                  <h2 id="purchase-payment-heading">Payment &amp; notes</h2>
                  <p>Record the payment or add a note.</p>
                </div>
              </div>
              <div className="import-fields-grid">
                <label className="import-field">
                  <span>Payment method</span>
                  <select defaultValue="" name="paymentMethod">
                    <option value="">Select method</option>
                    {(lists?.paymentMethods ?? []).map((method) => (
                      <option key={method.id} value={method.id}>{method.name}</option>
                    ))}
                  </select>
                </label>
                <label className="import-field">
                  <span>Amount paid <span className="optional-label">Optional</span></span>
                  <div className="input-with-prefix">
                    <span>৳</span>
                    <input
                      max={grandTotal}
                      min="0"
                      name="amountPaid"
                      onChange={(event) => setAmountPaid(event.target.value)}
                      placeholder="0.00"
                      step="0.01"
                      type="number"
                      value={amountPaid}
                    />
                  </div>
                </label>
                <label className="import-field import-field-full">
                  <span>Notes <span className="optional-label">Optional</span></span>
                  <textarea name="notes" placeholder="Add any useful details about this purchase" rows={3} />
                </label>
              </div>
            </section>

            <div className="import-form-actions">
              <Link className="secondary-button" href="/">Cancel</Link>
              <div className="save-action-group">
                <div className="save-action-buttons">
                  <button className="primary-button" disabled={saving || !lists || saved} name="saveAction" type="submit" value="save">
                    {saving ? "Saving…" : saved ? "Purchase saved" : "Save purchase"}
                  </button>
                  <button className="secondary-button save-more-button" disabled={saving || !lists || saved} name="saveAction" type="submit" value="add-more">
                    Save Purchase and Add More
                  </button>
                </div>
                <span>Purchase details are saved to this computer.</span>
              </div>
            </div>
          </div>

          <aside className="import-summary sale-summary" aria-labelledby="purchase-summary-heading">
            <div className="summary-card-heading">
              <span className="summary-heading-icon" aria-hidden="true">৳</span>
              <div>
                <h2 id="purchase-summary-heading">Purchase summary</h2>
                <p>Calculated from selected items.</p>
              </div>
            </div>
            <div className="sale-summary-lines">
              {calculatedLines.map((line, index) => (
                <div className="sale-summary-line" key={line.id}>
                  <span>{line.product.trim() || `Product ${index + 1}`}</span>
                  <strong>{money(line.total)}</strong>
                </div>
              ))}
            </div>
            <div className="sale-grand-total">
              <span>Total purchase</span>
              <strong>{money(grandTotal)}</strong>
            </div>
            <div className="sale-summary-line">
              <span>Amount paid</span>
              <strong>{money(paidAmount)}</strong>
            </div>
            <div className="sale-grand-total">
              <span>Remaining due</span>
              <strong>{money(amountDue)}</strong>
            </div>
            <div className="summary-help">
              <span aria-hidden="true">✓</span>
              <p>Each line total is calculated from its unit cost and quantity.</p>
            </div>
          </aside>
        </form>
      </main>
    </div>
  );
}
