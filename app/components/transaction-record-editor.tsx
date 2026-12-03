"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import { useErpBusinessLists } from "../lib/use-erp-business-lists";
import { notifyActionAlert } from "./action-alert";
import EditModal from "./edit-modal";
import type { TransactionEditDetails, TransactionEditItem } from "../types/erp-api";

type RecordType = "sales" | "purchases" | "paddy" | "expenses";
type Line = Omit<TransactionEditItem, "type"> & { key: number; type: "product" | "service" | ""; itemId: string; productName: string; description: string; quantity: string; unitPrice: string; unitCost: string };
type Draft = {
  date: string; reference: string; notes: string; customerName: string; supplierId: string;
  category: string; categoryId: string; reasonId: string; amount: string; amountPaid: string;
  amountReceived: string; paymentMethodId: string; variety: string; quantity: string; unit: string; rate: string;
};
const money = (amount: number) => "৳ " + amount.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function makeLines(details: TransactionEditDetails): Line[] {
  return (details.items ?? []).map((item, index) => ({
    ...item, key: index + 1, type: item.type ?? "", itemId: String(item.itemId ?? ""),
    productName: item.productName ?? "", description: item.description ?? "",
    quantity: String(item.quantity), unitPrice: String(item.unitPrice ?? ""),
    unitCost: String(item.unitCost ?? ""),
  }));
}

export default function TransactionRecordEditor({ type, id, title, onCancel, onSaved }: {
  type: RecordType; id: number; title: string; onCancel: () => void; onSaved: () => void;
}) {
  const { lists, error: listsError } = useErpBusinessLists();
  const [details, setDetails] = useState<TransactionEditDetails | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [packages, setPackages] = useState<Array<{ category: string; quantity: string }>>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getErpApi().getTransactionDetails(type, id).then((row) => {
      if (!active) return;
      setDetails(row);
      setLines(makeLines(row));
      setPackages((row.packages ?? []).map((item) => ({ category: item.category, quantity: String(item.quantity) })));
      setDraft({
        date: row.date, reference: row.reference ?? "", notes: row.notes ?? "",
        customerName: row.customerName ?? "", supplierId: String(row.supplierId ?? ""),
        category: row.category ?? "", categoryId: String(row.categoryId ?? ""),
        reasonId: String(row.reasonId ?? ""), amount: String(row.amount ?? ""),
        amountPaid: String(row.amountPaid ?? 0), amountReceived: String(row.amountReceived ?? 0),
        paymentMethodId: String(row.paymentMethodId ?? ""), variety: row.variety ?? "",
        quantity: String(row.quantity ?? ""), unit: row.unit ?? "kg", rate: String(row.rate ?? ""),
      });
    }).catch((cause: unknown) => { if (active) setError(getErrorMessage(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, type]);

  const set = (field: keyof Draft, value: string) => setDraft((current) => current ? { ...current, [field]: value } : current);
  const lineChange = (key: number, patch: Partial<Line>) => setLines((current) => current.map((line) => line.key === key ? { ...line, ...patch } : line));
  const addLine = () => setLines((current) => [...current, { key: current.reduce((max, item) => Math.max(max, item.key), 0) + 1, type: "", itemId: "", productName: "", description: "", quantity: "1", unitPrice: "0", unitCost: "0" }]);
  const readAttachments = async (files: FileList | null) => Promise.all(Array.from(files ?? []).map((file) => new Promise<{ name: string; mimeType: string; dataBase64: string }>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, mimeType: file.type || "application/octet-stream", dataBase64: String(reader.result).split(",")[1] ?? "" });
    reader.onerror = () => reject(new Error("Could not read " + file.name));
    reader.readAsDataURL(file);
  })));
  const selectedCategory = lists?.expenseCategories.find((item) => String(item.id) === draft?.categoryId);
  const total = type === "sales" ? lines.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0)
    : type === "purchases" ? lines.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitCost || 0), 0)
      : type === "paddy" ? Number(draft?.quantity || 0) * Number(draft?.rate || 0) : Number(draft?.amount || 0);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError("");
    const common = { date: draft.date, reference: draft.reference, notes: draft.notes };
    try {
      if (type === "sales") await getErpApi().updateTransaction(type, id, {
        ...common, customerName: draft.customerName, amountPaid: Number(draft.amountPaid || 0),
        paymentMethodId: draft.paymentMethodId ? Number(draft.paymentMethodId) : undefined,
        items: lines.map((line) => ({ saleItemId: line.saleItemId, type: line.type as "product" | "service", itemId: Number(line.itemId), quantity: Number(line.quantity), unitPrice: Number(line.unitPrice) })),
      });
      if (type === "purchases") await getErpApi().updateTransaction(type, id, {
        ...common, supplierId: Number(draft.supplierId), category: draft.category,
        amountPaid: Number(draft.amountPaid || 0), paymentMethodId: draft.paymentMethodId ? Number(draft.paymentMethodId) : undefined,
        items: lines.map((line) => ({ purchaseItemId: line.purchaseItemId, productName: line.productName, description: line.description, quantity: Number(line.quantity), unitCost: Number(line.unitCost), attachments: line.attachments ?? [] })),
      });
      if (type === "paddy") await getErpApi().updateTransaction(type, id, {
        ...common, supplierId: Number(draft.supplierId), variety: draft.variety, quantity: Number(draft.quantity),
        unit: draft.unit, rate: Number(draft.rate), amountReceived: Number(draft.amountReceived || 0),
        paymentMethodId: draft.paymentMethodId ? Number(draft.paymentMethodId) : undefined,
        packages: packages.map((item) => ({ category: item.category, quantity: Number(item.quantity) })),
      });
      if (type === "expenses") await getErpApi().updateTransaction(type, id, {
        ...common, reasonId: Number(draft.reasonId), amount: Number(draft.amount), paymentMethodId: Number(draft.paymentMethodId),
      });
      notifyActionAlert({ type: "update", title: title + " updated", message: "All record details were saved." });
      onSaved();
    } catch (cause) {
      setError(getErrorMessage(cause));
      notifyActionAlert({ type: "error", title: "Could not update " + title.toLowerCase(), message: getErrorMessage(cause) });
    } finally { setSaving(false); }
  };

  return (
    <EditModal labelledBy="transaction-edit-title" onDismiss={onCancel}>
      <div className="panel-heading"><div><h2 id="transaction-edit-title">Edit {title}</h2><p>{details?.customerName || (details?.total === undefined ? "Update the complete saved record." : money(details.total))}</p></div><button className="secondary-button" onClick={onCancel} type="button">Close</button></div>
      {(error || listsError) && <p className="company-logo-error" role="alert">{error || listsError}</p>}
      {loading && <p role="status">Loading full record details…</p>}
      {!loading && draft && lists && (
        <form className="transaction-edit-form" onSubmit={save}>
          <div className="import-fields-grid">
            {type === "sales" && <label className="import-field"><span>Customer</span><input maxLength={150} onChange={(event) => set("customerName", event.target.value)} value={draft.customerName} /></label>}
            {(type === "purchases" || type === "paddy") && <label className="import-field"><span>Supplier</span><select onChange={(event) => set("supplierId", event.target.value)} required value={draft.supplierId}><option value="">Select supplier</option>{lists.suppliers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
            {type === "purchases" && <label className="import-field"><span>Category</span><input onChange={(event) => set("category", event.target.value)} required value={draft.category} /></label>}
            <label className="import-field"><span>Date</span><input onChange={(event) => set("date", event.target.value)} required type="date" value={draft.date} /></label>
            <label className="import-field"><span>Reference</span><input maxLength={150} onChange={(event) => set("reference", event.target.value)} value={draft.reference} /></label>

            {(type === "sales" || type === "purchases") && <div className="import-field-full transaction-edit-lines"><div className="transaction-edit-subheading"><strong>{type === "sales" ? "Sale items" : "Purchase items"}</strong><button className="secondary-button" onClick={addLine} type="button">Add item</button></div>{lines.map((line) => <div className="transaction-edit-line" key={line.key}>
              {type === "sales" ? <>
                <label className="import-field"><span>Type</span><select onChange={(event) => lineChange(line.key, { type: event.target.value as Line["type"], itemId: "" })} value={line.type}><option value="">Select</option><option value="product">Product</option><option value="service">Service</option></select></label>
                <label className="import-field"><span>Item</span><select disabled={!line.type} onChange={(event) => lineChange(line.key, { itemId: event.target.value })} value={line.itemId}><option value="">Select item</option>{(line.type === "product" ? lists.products : lists.services).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label className="import-field"><span>Unit price</span><input min="0" onChange={(event) => lineChange(line.key, { unitPrice: event.target.value })} step="0.01" type="number" value={line.unitPrice} /></label>
              </> : <>
                <label className="import-field"><span>Product name</span><input onChange={(event) => lineChange(line.key, { productName: event.target.value })} required value={line.productName} /></label>
                <label className="import-field"><span>Description</span><input onChange={(event) => lineChange(line.key, { description: event.target.value })} value={line.description} /></label>
                <label className="import-field"><span>Unit cost</span><input min="0" onChange={(event) => lineChange(line.key, { unitCost: event.target.value })} step="0.01" type="number" value={line.unitCost} /></label>
                <label className="import-field"><span>Attachments</span><input accept="image/*,video/*,application/pdf" multiple onChange={async (event) => { try { const added = await readAttachments(event.target.files); lineChange(line.key, { attachments: [...(line.attachments ?? []), ...added] }); event.target.value = ""; } catch (cause) { setError(getErrorMessage(cause)); } }} type="file" />{(line.attachments ?? []).map((file, fileIndex) => <span className="transaction-edit-attachment" key={file.id ?? file.name + fileIndex}>{file.name}<button aria-label={"Remove " + file.name} className="transaction-attachment-remove" onClick={() => lineChange(line.key, { attachments: (line.attachments ?? []).filter((_, index) => index !== fileIndex) })} type="button">×</button></span>)}</label>
              </>}
              <label className="import-field"><span>Quantity</span><input min="0.01" onChange={(event) => lineChange(line.key, { quantity: event.target.value })} step="0.01" type="number" value={line.quantity} /></label>
              <button className="user-delete-button" disabled={lines.length <= 1} onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))} type="button">Remove</button>
            </div>)}</div>}

            {type === "paddy" && <>
              <label className="import-field"><span>Variety / grade</span><input onChange={(event) => set("variety", event.target.value)} required value={draft.variety} /></label>
              <label className="import-field"><span>Quantity</span><input min="0.01" onChange={(event) => set("quantity", event.target.value)} required step="0.01" type="number" value={draft.quantity} /></label>
              <label className="import-field"><span>Unit</span><input onChange={(event) => set("unit", event.target.value)} required value={draft.unit} /></label>
              <label className="import-field"><span>Rate</span><input min="0" onChange={(event) => set("rate", event.target.value)} required step="0.01" type="number" value={draft.rate} /></label>
              <div className="import-field-full transaction-edit-lines"><div className="transaction-edit-subheading"><strong>Packages</strong><button className="secondary-button" onClick={() => setPackages((current) => [...current, { category: "", quantity: "0" }])} type="button">Add package</button></div>{packages.map((item, index) => <div className="transaction-edit-line" key={"package-" + index}><label className="import-field"><span>Category</span><input onChange={(event) => setPackages((current) => current.map((part, i) => i === index ? { ...part, category: event.target.value } : part))} required value={item.category} /></label><label className="import-field"><span>Quantity</span><input min="0.01" onChange={(event) => setPackages((current) => current.map((part, i) => i === index ? { ...part, quantity: event.target.value } : part))} required step="0.01" type="number" value={item.quantity} /></label><button className="user-delete-button" disabled={packages.length <= 1} onClick={() => setPackages((current) => current.filter((_, i) => i !== index))} type="button">Remove</button></div>)}</div>
            </>}

            {type === "expenses" && <>
              <label className="import-field"><span>Category</span><select onChange={(event) => { set("categoryId", event.target.value); set("reasonId", ""); }} value={draft.categoryId}><option value="">Select category</option>{lists.expenseCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className="import-field"><span>Reason</span><select onChange={(event) => set("reasonId", event.target.value)} required value={draft.reasonId}><option value="">Select reason</option>{(selectedCategory?.reasons ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className="import-field"><span>Amount</span><input min="0.01" onChange={(event) => set("amount", event.target.value)} required step="0.01" type="number" value={draft.amount} /></label>
            </>}

            {(type === "sales" || type === "purchases" || type === "paddy") && <>
              {type === "sales" && <label className="import-field"><span>Amount received</span><input min="0" onChange={(event) => set("amountPaid", event.target.value)} step="0.01" type="number" value={draft.amountPaid} /></label>}
              {type === "purchases" && <label className="import-field"><span>Amount paid</span><input min="0" onChange={(event) => set("amountPaid", event.target.value)} step="0.01" type="number" value={draft.amountPaid} /></label>}
              {type === "paddy" && <label className="import-field"><span>Amount received</span><input min="0" onChange={(event) => set("amountReceived", event.target.value)} step="0.01" type="number" value={draft.amountReceived} /></label>}
            </>}
            <label className="import-field"><span>Payment account</span><select onChange={(event) => set("paymentMethodId", event.target.value)} required={type === "expenses" || Number(draft.amountPaid || draft.amountReceived) > 0} value={draft.paymentMethodId}><option value="">Select account</option>{lists.paymentMethods.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="import-field import-field-full"><span>Notes</span><textarea maxLength={2000} onChange={(event) => set("notes", event.target.value)} rows={3} value={draft.notes} /></label>
          </div>
          <div className="transaction-edit-footer"><strong>Updated total: {money(total)}</strong><div className="user-profile-actions"><button className="secondary-button" onClick={onCancel} type="button">Cancel</button><button className="primary-button" disabled={saving || loading} type="submit">{saving ? "Saving…" : "Save all changes"}</button></div></div>
        </form>
      )}
    </EditModal>
  );
}
