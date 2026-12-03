"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import { notifyActionAlert } from "./action-alert";
import TransactionRecordEditor from "./transaction-record-editor";
import { useWorkspacePermissions } from "../lib/permissions";

type RegisterType = Parameters<ReturnType<typeof getErpApi>["getTransactionRegister"]>[0];

type RegisterDefinition = {
  title: string;
  description: string;
  partyLabel: string;
  detailsLabel: string;
  totalLabel: string;
  paidLabel: string;
  addLabel: string;
  addHref: string;
  emptyText: string;
};

const definitions = {
  sales: {
    title: "Sales",
    description: "All sales recorded for your business.",
    partyLabel: "Customer",
    detailsLabel: "Items",
    totalLabel: "Sale total",
    paidLabel: "Received",
    addLabel: "Add sale",
    addHref: "/sales",
    emptyText: "Sales you record will appear here.",
  },
  purchases: {
    title: "Purchases",
    description: "All purchases recorded from your suppliers.",
    partyLabel: "Supplier",
    detailsLabel: "Category",
    totalLabel: "Purchase total",
    paidLabel: "Paid",
    addLabel: "Add purchase",
    addHref: "/purchase",
    emptyText: "Purchases you record will appear here.",
  },
  paddy: {
    title: "Paddy imports",
    description: "Paddy crushing entries and payments received from suppliers.",
    partyLabel: "Supplier",
    detailsLabel: "Variety and quantity",
    totalLabel: "Service total",
    paidLabel: "Received",
    addLabel: "Import paddy",
    addHref: "/import-paddy",
    emptyText: "Paddy entries you record will appear here.",
  },
  expenses: {
    title: "Expenses",
    description: "All expenses recorded for your business.",
    partyLabel: "Category",
    detailsLabel: "Reason",
    totalLabel: "Expense total",
    paidLabel: "Paid",
    addLabel: "Add expense",
    addHref: "/expense",
    emptyText: "Expenses you record will appear here.",
  },
} satisfies Record<RegisterType, RegisterDefinition>;

const money = (amount: number) => `৳ ${amount.toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function TransactionRegister({ type }: { type: RegisterType }) {
  const permissions = useWorkspacePermissions();
  const hasEntryActions = permissions.canEditEntry || permissions.canDeleteEntry;
  const definition = definitions[type];
  const [records, setRecords] = useState<Awaited<ReturnType<ReturnType<typeof getErpApi>["getTransactionRegister"]>>>([]);
  const [suppliers, setSuppliers] = useState<Array<{ id: number; name: string }>>([]);
  const [products, setProducts] = useState<Array<{ id: number; name: string }>>([]);
  const [services, setServices] = useState<Array<{ id: number; name: string }>>([]);
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [supplierId, setSupplierId] = useState<number | null>(null);
  const [productId, setProductId] = useState<number | null>(null);
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [category, setCategory] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [filtersLoading, setFiltersLoading] = useState(type === "purchases" || type === "paddy" || type === "sales");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const canFilterSupplier = type === "purchases" || type === "paddy";
  const canFilterSalesItems = type === "sales";
  const canFilterCategory = type === "purchases" || type === "expenses";
  const needsCatalogFilters = canFilterSupplier || canFilterSalesItems || canFilterCategory;

  useEffect(() => {
    let active = true;
    getErpApi().getTransactionRegister(
      type,
      canFilterSupplier ? supplierId ?? undefined : undefined,
      startDate || undefined,
      endDate || undefined,
      canFilterSalesItems ? productId ?? undefined : undefined,
      canFilterSalesItems ? serviceId ?? undefined : undefined,
      canFilterCategory ? category || undefined : undefined,
    )
      .then((entries) => {
        if (active) setRecords(entries);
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
  }, [canFilterCategory, canFilterSalesItems, canFilterSupplier, category, endDate, productId, refreshKey, serviceId, startDate, supplierId, type]);

  const deleteRecord = async (record: typeof records[number]) => {
    if (!window.confirm(`Delete this ${definition.title.toLowerCase().replace(/s$/, "")} record? Its linked payment entries will also be removed.`)) return;
    try {
      await getErpApi().deleteTransaction(type, record.id);
      setRecords((current) => current.filter((item) => item.id !== record.id));
      notifyActionAlert({ type: "delete", title: "Record deleted", message: "The record and its linked payment entries were deleted." });
    } catch (cause) {
      setError(getErrorMessage(cause));
      notifyActionAlert({ type: "error", title: "Could not delete record", message: getErrorMessage(cause) });
    }
  };

  useEffect(() => {
    if (!needsCatalogFilters) return;
    let active = true;
    getErpApi().getBusinessLists()
      .then((lists) => {
        if (!active) return;
        setSuppliers(lists.suppliers);
        setProducts(lists.products);
        setServices(lists.services);
        setCategories(lists.expenseCategories);
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setFiltersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [needsCatalogFilters]);

  const total = records.reduce((sum, record) => sum + record.total, 0);
  const paid = records.reduce((sum, record) => sum + record.paid, 0);
  const balance = records.reduce((sum, record) => sum + record.balance, 0);

  return (
    <div className="import-shell">
      <main className="import-content company-list-page transaction-register-page">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <span>{definition.title}</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">▤</span>
            <div>
              <p className="import-eyebrow">TRANSACTION REGISTER</p>
              <h1>{definition.title}</h1>
              <p className="import-subtitle">{definition.description}</p>
            </div>
          </div>
          <Link className="primary-button transaction-add-button" href={definition.addHref}>
            <span aria-hidden="true">+</span>
            {definition.addLabel}
          </Link>
        </div>

        <section className="supplier-ledger-summary" aria-label={`${definition.title} totals`}>
          <article className="summary-card">
            <div className="card-topline"><span>Total records</span><span className="metric-icon metric-icon-1">#</span></div>
            <p className="metric-value">{loading ? "—" : records.length.toLocaleString("en-BD")}</p>
            <p className="metric-detail">{definition.title} saved in your database</p>
          </article>
          <article className="summary-card">
            <div className="card-topline"><span>Total amount</span><span className="metric-icon metric-icon-2">৳</span></div>
            <p className="metric-value">{loading ? "—" : money(total)}</p>
            <p className="metric-detail">{definition.totalLabel} across all records</p>
          </article>
          <article className="summary-card">
            <div className="card-topline"><span>{definition.paidLabel}</span><span className="metric-icon metric-icon-3">✓</span></div>
            <p className="metric-value">{loading ? "—" : money(paid)}</p>
            <p className="metric-detail">Payments recorded against these entries</p>
          </article>
          <article className="summary-card">
            <div className="card-topline"><span>Balance</span><span className="metric-icon metric-icon-4">…</span></div>
            <p className="metric-value">{loading ? "—" : money(balance)}</p>
            <p className="metric-detail">{type === "sales" || type === "paddy" ? "Still to receive" : "Still to pay"}</p>
          </article>
        </section>

        <section className="panel company-list-panel" aria-labelledby="transaction-register-heading">
          <div className="panel-heading">
            <div>
              <h2 id="transaction-register-heading">All {definition.title.toLowerCase()}</h2>
              <p>Newest entries are shown first.</p>
            </div>
            <div className="transaction-register-tools">
              <label className="transaction-date-filter">
                <span>Start date</span>
                <input
                  aria-label="Filter from start date"
                  onChange={(event) => {
                    setLoading(true);
                    setError("");
                    setStartDate(event.target.value);
                  }}
                  type="date"
                  value={startDate}
                />
              </label>
              <label className="transaction-date-filter">
                <span>End date</span>
                <input
                  aria-label="Filter through end date"
                  onChange={(event) => {
                    setLoading(true);
                    setError("");
                    setEndDate(event.target.value);
                  }}
                  type="date"
                  value={endDate}
                />
              </label>
              {canFilterSupplier && (
                <label className="transaction-supplier-filter">
                  <span>Supplier</span>
                  <select
                    disabled={filtersLoading}
                    onChange={(event) => {
                      setLoading(true);
                      setError("");
                      setSupplierId(event.target.value ? Number(event.target.value) : null);
                    }}
                    value={supplierId === null ? "" : String(supplierId)}
                  >
                    <option value="">All suppliers</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                    ))}
                  </select>
                </label>
              )}
              {canFilterCategory && (
                <label className="transaction-supplier-filter">
                  <span>Category</span>
                  <select
                    disabled={filtersLoading}
                    onChange={(event) => {
                      setLoading(true);
                      setError("");
                      setCategory(event.target.value);
                    }}
                    value={category}
                  >
                    <option value="">All categories</option>
                    {categories.map((item) => (
                      <option key={item.id} value={item.name}>{item.name}</option>
                    ))}
                  </select>
                </label>
              )}
              {canFilterSalesItems && (
                <>
                  <label className="transaction-supplier-filter">
                    <span>Product</span>
                    <select
                      disabled={filtersLoading}
                      onChange={(event) => {
                        setLoading(true);
                        setError("");
                        setProductId(event.target.value ? Number(event.target.value) : null);
                      }}
                      value={productId === null ? "" : String(productId)}
                    >
                      <option value="">All products</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>{product.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="transaction-supplier-filter">
                    <span>Service</span>
                    <select
                      disabled={filtersLoading}
                      onChange={(event) => {
                        setLoading(true);
                        setError("");
                        setServiceId(event.target.value ? Number(event.target.value) : null);
                      }}
                      value={serviceId === null ? "" : String(serviceId)}
                    >
                      <option value="">All services</option>
                      {services.map((service) => (
                        <option key={service.id} value={service.id}>{service.name}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <span className="cash-only-badge">{loading ? "Loading…" : `${records.length} records`}</span>
            </div>
          </div>

          {error && <p className="company-list-error" role="alert">{error}</p>}

          <div className="cash-table-wrap">
            <table className="cash-table hr-table transaction-register-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">{definition.partyLabel}</th>
                  <th scope="col">{definition.detailsLabel}</th>
                  <th scope="col">Reference</th>
                  <th scope="col">{definition.totalLabel}</th>
                  <th scope="col">{definition.paidLabel}</th>
                  <th scope="col">Balance</th>
                  {hasEntryActions && <th scope="col">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{record.date}</td>
                    <td>{record.party}</td>
                    <td>{record.details || "—"}</td>
                    <td>{record.reference || "—"}</td>
                    <td>{money(record.total)}</td>
                    <td>{money(record.paid)}</td>
                    <td>{money(record.balance)}</td>
                    {hasEntryActions && <td className="transaction-actions-cell">
                      {permissions.canEditEntry && <button className="secondary-button" onClick={() => setEditingId(record.id)} type="button">Edit</button>}
                      {permissions.canDeleteEntry && <button className="user-delete-button" onClick={() => void deleteRecord(record)} type="button">Delete</button>}
                    </td>}
                  </tr>
                ))}
                {!loading && !error && records.length === 0 && (
                  <tr>
                    <td className="cash-empty-cell" colSpan={hasEntryActions ? 8 : 7}>
                      <span className="cash-empty-icon" aria-hidden="true">▤</span>
                      <strong>No {definition.title.toLowerCase()} recorded yet</strong>
                      <span>{definition.emptyText}</span>
                      <Link className="hr-empty-add" href={definition.addHref}>{definition.addLabel}</Link>
                    </td>
                  </tr>
                )}
                {loading && (
                  <tr><td className="transaction-register-loading" colSpan={hasEntryActions ? 8 : 7}>Loading records…</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="cash-data-notice">These records are loaded from this computer&apos;s ERP database.</p>
        </section>
        {editingId !== null && (
          <TransactionRecordEditor
            id={editingId}
            onCancel={() => setEditingId(null)}
            onSaved={() => {
              setEditingId(null);
              setLoading(true);
              setRefreshKey((value) => value + 1);
            }}
            title={definition.title.slice(0, -1).toLowerCase()}
            type={type}
          />
        )}
      </main>
    </div>
  );
}
