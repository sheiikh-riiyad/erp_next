"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import { notifyActionAlert } from "../components/action-alert";
import { useWorkspacePermissions } from "../lib/permissions";

type ContactType = "suppliers" | "customers";
type Contact = { id: number; name: string; phone: string; address?: string; email?: string };

export default function ContactsRegister() {
  const permissions = useWorkspacePermissions();
  const hasEditActions = permissions.canEditEntry;
  const [activeType, setActiveType] = useState<ContactType>("suppliers");
  const [contacts, setContacts] = useState<Record<ContactType, Contact[]>>({ suppliers: [], customers: [] });
  const [loading, setLoading] = useState(true);
  const [editingContact, setEditingContact] = useState<Contact | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getErpApi().getContacts()
      .then((data) => {
        if (active) setContacts(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const openAdd = () => {
    setName("");
    setPhone("");
    setAddress("");
    setEmail("");
    setError("");
    setEditingContact(null);
  };

  const openEdit = (contact: Contact) => {
    if (!permissions.canEditEntry) return;
    setName(contact.name);
    setPhone(contact.phone ?? "");
    setAddress(contact.address ?? "");
    setEmail(contact.email ?? "");
    setError("");
    setEditingContact(contact);
  };

  const saveContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const wasEditing = Boolean(editingContact?.id);
    if (wasEditing && !permissions.canEditEntry) return;
    setSaving(true);
    setError("");
    try {
      const contact = await getErpApi().saveContact({
        id: editingContact?.id,
        type: activeType === "suppliers" ? "supplier" : "customer",
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        email: email.trim(),
      });
      setContacts((current) => ({
        ...current,
        [activeType]: [
          ...current[activeType].filter((item) => item.id !== contact.id),
          contact,
        ].sort((first, second) => first.name.localeCompare(second.name)),
      }));
      setEditingContact(undefined);
      notifyActionAlert({ type: wasEditing ? "update" : "create", title: wasEditing ? `${singular} updated` : `${singular} created`, message: `${contact.name} was ${wasEditing ? "updated" : "added"} successfully.` });
    } catch (cause) {
      setError(getErrorMessage(cause));
      notifyActionAlert({ type: "error", title: `Could not save ${singular}`, message: getErrorMessage(cause) });
    } finally {
      setSaving(false);
    }
  };

  const list = contacts[activeType];
  const singular = activeType === "suppliers" ? "supplier" : "customer";

  return (
    <div className="import-shell">
      <main className="import-content company-list-page transaction-register-page">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <span>Suppliers &amp; Customers</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">♙</span>
            <div>
              <p className="import-eyebrow">CONTACTS</p>
              <h1>Suppliers &amp; Customers</h1>
              <p className="import-subtitle">Manage contacts and review their account ledgers.</p>
            </div>
          </div>
          <button className="primary-button transaction-add-button" disabled={loading} onClick={openAdd} type="button">
            <span aria-hidden="true">+</span>
            Add {singular}
          </button>
        </div>

        <section className="panel company-list-panel" aria-labelledby="contacts-heading">
          <div className="contacts-toolbar">
            <div className="contacts-tabs" role="tablist" aria-label="Contact type">
              <button
                aria-selected={activeType === "suppliers"}
                className={`contacts-tab${activeType === "suppliers" ? " contacts-tab-active" : ""}`}
                onClick={() => setActiveType("suppliers")}
                role="tab"
                type="button"
              >
                Suppliers
              </button>
              <button
                aria-selected={activeType === "customers"}
                className={`contacts-tab${activeType === "customers" ? " contacts-tab-active" : ""}`}
                onClick={() => setActiveType("customers")}
                role="tab"
                type="button"
              >
                Customers
              </button>
            </div>
            <span className="cash-only-badge">{loading ? "Loading…" : `${list.length} ${activeType}`}</span>
          </div>

          <div role="tabpanel">
            <div className="panel-heading contacts-list-heading">
              <div>
                <h2 id="contacts-heading">{activeType}</h2>
                <p>Select a {singular} to view its ledger.</p>
              </div>
            </div>

            {error && <p className="company-list-error" role="alert">{error}</p>}

            <div className="cash-table-wrap">
              <table className="cash-table hr-table">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">{activeType === "suppliers" ? "Supplier" : "Customer"}</th>
                    {activeType === "suppliers" && <th scope="col">Address</th>}
                    <th scope="col">Contact number</th>
                    {activeType === "suppliers" && <th scope="col">Email address</th>}
                    {hasEditActions && <th scope="col">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {list.map((contact, index) => (
                    <tr key={contact.id}>
                      <td>{index + 1}</td>
                      <td>{contact.name}</td>
                      {activeType === "suppliers" && <td>{contact.address || "—"}</td>}
                      <td>{contact.phone || "—"}</td>
                      {activeType === "suppliers" && <td>{contact.email || "—"}</td>}
                      {hasEditActions && <td>
                        <div className="contact-row-actions">
                          <Link
                            className="company-list-row-edit"
                            href={activeType === "suppliers"
                              ? `/profile/suppliers/${contact.id}`
                              : `/profile/customers/${contact.id}`}
                          >
                            View ledger
                          </Link>
                          {permissions.canEditEntry && <button className="company-list-row-edit" onClick={() => openEdit(contact)} type="button">Edit</button>}
                        </div>
                      </td>}
                    </tr>
                  ))}
                  {!loading && !error && list.length === 0 && (
                    <tr>
                      <td className="cash-empty-cell" colSpan={activeType === "suppliers" ? (hasEditActions ? 6 : 5) : (hasEditActions ? 4 : 3)}>
                        <span className="cash-empty-icon" aria-hidden="true">♙</span>
                        <strong>No {activeType} yet</strong>
                        <span>Add a {singular} to keep their details and ledger in one place.</span>
                        <button className="hr-empty-add" onClick={openAdd} type="button">Add {singular}</button>
                      </td>
                    </tr>
                  )}
                  {loading && <tr><td className="transaction-register-loading" colSpan={activeType === "suppliers" ? (hasEditActions ? 6 : 5) : (hasEditActions ? 4 : 3)}>Loading contacts…</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <p className="cash-data-notice">Supplier purchases and paddy crushing entries are recorded in separate account balances.</p>
        </section>
      </main>

      {editingContact !== undefined && (
        <div
          className="erp-modal-backdrop"
          onKeyDown={(event) => {
            if (event.key === "Escape" && !saving) setEditingContact(undefined);
          }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setEditingContact(undefined);
          }}
          role="presentation"
        >
          <section aria-labelledby="add-contact-title" aria-modal="true" className="erp-modal" role="dialog">
            <div className="erp-modal-header">
              <div>
                <p className="import-eyebrow">CONTACTS</p>
                <h2 id="add-contact-title">{editingContact ? `Edit ${singular}` : `Add ${singular}`}</h2>
                <p>Save a contact for transactions and ledger tracking.</p>
              </div>
              <button aria-label="Close dialog" className="erp-modal-close" disabled={saving} onClick={() => setEditingContact(undefined)} type="button">×</button>
            </div>
            <form className="erp-modal-form" onSubmit={saveContact}>
              {error && <p className="company-list-error" role="alert">{error}</p>}
              <label className="import-field">
                <span>{activeType === "suppliers" ? "Supplier" : "Customer"} name <span className="required-mark">*</span></span>
                <input autoFocus onChange={(event) => setName(event.target.value)} required value={name} />
              </label>
              {activeType === "suppliers" && (
                <label className="import-field">
                  <span>Address <span className="optional-label">Optional</span></span>
                  <textarea autoComplete="street-address" onChange={(event) => setAddress(event.target.value)} rows={2} value={address} />
                </label>
              )}
              <label className="import-field">
                <span>Contact number <span className="optional-label">Optional</span></span>
                <input autoComplete="tel" onChange={(event) => setPhone(event.target.value)} type="tel" value={phone} />
              </label>
              {activeType === "suppliers" && (
                <label className="import-field">
                  <span>Email address <span className="optional-label">Optional</span></span>
                  <input autoComplete="email" onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
                </label>
              )}
              <div className="erp-modal-footer">
                <button className="secondary-button" disabled={saving} onClick={() => setEditingContact(undefined)} type="button">Cancel</button>
                <button className="primary-button" disabled={saving} type="submit">{saving ? "Saving…" : editingContact ? `Save ${singular}` : `Add ${singular}`}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
