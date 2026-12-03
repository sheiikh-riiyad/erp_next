"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import type { BusinessListDefinition } from "./business-list-data";
import { saveBusinessListEntries, useBusinessListSnapshot } from "./business-list-storage";
import type { BusinessListRecord } from "./business-list-storage";
import { notifyActionAlert } from "../components/action-alert";
import { useWorkspacePermissions } from "../lib/permissions";

type BusinessListManagerProps = {
  list: BusinessListDefinition;
};

type EditorState = {
  mode: "add" | "edit";
  index?: number;
};

export default function BusinessListManager({ list }: BusinessListManagerProps) {
  const permissions = useWorkspacePermissions();
  const snapshot = useBusinessListSnapshot(list.id);
  const items = snapshot.items;
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [draft, setDraft] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [unit, setUnit] = useState("unit");
  const [unitPrice, setUnitPrice] = useState("0");
  const [isCash, setIsCash] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const openAdd = () => {
    setDraft("");
    setPhone("");
    setAddress("");
    setEmail("");
    setUnit(list.id === "services" ? "service" : "unit");
    setUnitPrice("0");
    setIsCash(false);
    setEditor({ mode: "add" });
  };

  const openEdit = (index: number) => {
    if (!permissions.canEditEntry) return;
    const item = snapshot.records[index];
    setDraft(item.name);
    setPhone(item.phone ?? "");
    setAddress(item.address ?? "");
    setEmail(item.email ?? "");
    setUnit(item.unit ?? "unit");
    setUnitPrice(String(item.unitPrice ?? 0));
    setIsCash(item.isCash === true || item.isCash === 1);
    setEditor({ mode: "edit", index });
  };

  const saveItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor) {
      return;
    }
    if (editor.mode === "edit" && !permissions.canEditEntry) return;

    const value = draft.trim();
    if (!value) {
      return;
    }

    const updatedItems: BusinessListRecord[] = editor.mode === "add"
      ? [...snapshot.records, {
        name: value,
        phone,
        address,
        email,
        unit,
        unitPrice: Number(unitPrice),
        isCash,
      }]
      : snapshot.records.map((item, index) => index === editor.index
        ? { ...item, name: value, phone, address, email, unit, unitPrice: Number(unitPrice), isCash }
        : item);
    if (list.id === "payment-methods") {
      const targetIndex = editor.mode === "add" ? updatedItems.length - 1 : editor.index ?? -1;
      const wasDefaultAccount = editor.mode === "edit" && snapshot.records[editor.index ?? -1]?.isCash;
      const defaultIndex = isCash ? targetIndex : wasDefaultAccount ? -1 : updatedItems.findIndex((item) => item.isCash === true || item.isCash === 1);
      updatedItems.forEach((item, index) => {
        item.isCash = index === defaultIndex;
      });
    }

    try {
      await saveBusinessListEntries(list.id, updatedItems);
      setSaveError("");
      setEditor(null);
      notifyActionAlert({ type: editor.mode === "add" ? "create" : "update", title: editor.mode === "add" ? "Item created" : "Changes saved", message: `${value} was ${editor.mode === "add" ? "added to" : "updated in"} ${list.title}.` });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save your changes.");
      notifyActionAlert({ type: "error", title: "Could not save changes", message: error instanceof Error ? error.message : "Please try again." });
    }
  };

  const deleteItem = async (index: number) => {
    if (!permissions.canDeleteEntry) return;
    const record = snapshot.records[index];
    if (!record?.id) {
      const message = "This item cannot be deleted because its database record is unavailable.";
      setSaveError(message);
      notifyActionAlert({ type: "error", title: "Could not delete item", message });
      return;
    }
    if (!window.confirm(`Delete "${record.name}" from ${list.title}? Existing transaction history will be preserved.`)) {
      return;
    }

    const updatedItems = snapshot.records.filter((_, itemIndex) => itemIndex !== index);
    if (list.id === "payment-methods") {
      if (updatedItems.length === 0) {
        const message = "At least one payment method must remain available.";
        setSaveError(message);
        notifyActionAlert({ type: "error", title: "Payment method required", message });
        return;
      }
      const deletedDefaultAccount = record.isCash === true || record.isCash === 1;
      updatedItems.forEach((item, itemIndex) => {
        item.isCash = deletedDefaultAccount ? itemIndex === 0 : item.isCash === true || item.isCash === 1;
      });
    }

    setIsDeleting(true);
    try {
      await saveBusinessListEntries(list.id, updatedItems);
      setSaveError("");
      notifyActionAlert({ type: "delete", title: "Item deleted", message: `${record.name} was removed from ${list.title}.` });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not delete this item.");
      notifyActionAlert({ type: "error", title: "Could not delete item", message: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="import-shell">
      <main className="import-content company-list-page">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <Link href="/profile">Company Profile</Link>
          <span aria-hidden="true">/</span>
          <span>{list.title}</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">{list.icon}</span>
            <div>
              <p className="import-eyebrow">COMPANY PROFILE</p>
              <h1>{list.title}</h1>
              <p className="import-subtitle">{list.detail}</p>
            </div>
          </div>
          <button className="primary-button company-list-add-button" disabled={snapshot.loading || isDeleting} onClick={openAdd} type="button">
            <span aria-hidden="true">+</span>
            Add {list.itemLabel.toLowerCase()}
          </button>
        </div>

        <section className="panel company-list-panel" aria-labelledby="business-list-heading">
          <div className="panel-heading">
            <div>
              <h2 id="business-list-heading">{list.title}</h2>
              <p>Manage the options available throughout your ERP.</p>
            </div>
            <span className="cash-only-badge">{items.length} items</span>
          </div>

          {(snapshot.error || saveError) && (
            <p className="company-list-error" role="alert">{snapshot.error || saveError}</p>
          )}

          <div className="cash-table-wrap">
            <table className="cash-table hr-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">{list.itemLabel}</th>
                  <th scope="col">Status</th>
                  {(permissions.canEditEntry || permissions.canDeleteEntry) && <th scope="col">Action</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={`${list.id}-${index}`}>
                    <td>{index + 1}</td>
                    <td>
                      {list.id === "suppliers" && snapshot.records[index]?.id
                        ? <Link href={`/profile/suppliers/${snapshot.records[index].id}`}>{item}</Link>
                        : item}
                    </td>
                    <td><span className="company-list-status">Available</span></td>
                    {(permissions.canEditEntry || permissions.canDeleteEntry) && <td>
                      {permissions.canEditEntry && <button
                        aria-label={`Edit ${item}`}
                        className="company-list-row-edit"
                        disabled={snapshot.loading || isDeleting}
                        onClick={() => openEdit(index)}
                        type="button"
                      >
                        <span aria-hidden="true">✎</span>
                        Edit
                      </button>}
                      {permissions.canDeleteEntry && <button
                        aria-label={`Delete ${item}`}
                        className="company-list-row-delete"
                        disabled={snapshot.loading || isDeleting}
                        onClick={() => void deleteItem(index)}
                        type="button"
                      >
                        <span aria-hidden="true">×</span>
                        Delete
                      </button>}
                    </td>}
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td className="cash-empty-cell" colSpan={permissions.canEditEntry || permissions.canDeleteEntry ? 4 : 3}>
                      <span className="cash-empty-icon" aria-hidden="true">{list.icon}</span>
                      <strong>No {list.title.toLowerCase()} yet</strong>
                      <span>Add an item to make it available in your ERP forms.</span>
                      <button className="hr-empty-add" onClick={openAdd} type="button">
                        Add {list.itemLabel.toLowerCase()}
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="cash-data-notice">Changes are saved to this computer&apos;s ERP database.</p>
        </section>
      </main>

      {editor && (
        <div
          className="erp-modal-backdrop"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setEditor(null);
            }
          }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setEditor(null);
            }
          }}
          role="presentation"
        >
          <section aria-labelledby="business-list-editor-title" aria-modal="true" className="erp-modal" role="dialog">
            <div className="erp-modal-header">
              <div>
                <p className="import-eyebrow">BUSINESS LIST</p>
                <h2 id="business-list-editor-title">
                  {editor.mode === "add" ? `Add ${list.itemLabel.toLowerCase()}` : `Edit ${list.itemLabel.toLowerCase()}`}
                </h2>
                <p>{list.title}</p>
              </div>
              <button
                aria-label="Close dialog"
                className="erp-modal-close"
                onClick={() => setEditor(null)}
                type="button"
              >
                ×
              </button>
            </div>
            <form className="erp-modal-form" onSubmit={saveItem}>
              <label className="import-field">
                <span>{list.itemLabel} name <span className="required-mark">*</span></span>
                <input
                  autoFocus
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={`Enter ${list.itemLabel.toLowerCase()} name`}
                  required
                  value={draft}
                />
              </label>
              {list.id === "suppliers" && (
                <>
                  <label className="import-field">
                    <span>Address <span className="optional-label">Optional</span></span>
                    <textarea autoComplete="street-address" onChange={(event) => setAddress(event.target.value)} rows={2} value={address} />
                  </label>
                  <div className="import-fields-grid">
                    <label className="import-field">
                      <span>Contact number <span className="optional-label">Optional</span></span>
                      <input autoComplete="tel" onChange={(event) => setPhone(event.target.value)} type="tel" value={phone} />
                    </label>
                    <label className="import-field">
                      <span>Email address <span className="optional-label">Optional</span></span>
                      <input autoComplete="email" onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
                    </label>
                  </div>
                </>
              )}
              {(list.id === "products" || list.id === "services") && (
                <div className="import-fields-grid">
                  <label className="import-field">
                    <span>Unit</span>
                    <input onChange={(event) => setUnit(event.target.value)} required value={unit} />
                  </label>
                  <label className="import-field">
                    <span>Unit price</span>
                    <input min="0" onChange={(event) => setUnitPrice(event.target.value)} required step="0.01" type="number" value={unitPrice} />
                  </label>
                </div>
              )}
              {list.id === "payment-methods" && (
                <label className="import-field">
                  <span><input checked={isCash} onChange={(event) => setIsCash(event.target.checked)} type="checkbox" /> Use as default cash account</span>
                </label>
              )}
              <div className="erp-modal-footer">
                <button className="secondary-button" onClick={() => setEditor(null)} type="button">
                  Cancel
                </button>
                <button className="primary-button" disabled={snapshot.loading} type="submit">
                  {editor.mode === "add" ? `Add ${list.itemLabel.toLowerCase()}` : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
