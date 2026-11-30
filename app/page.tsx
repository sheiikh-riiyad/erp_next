"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getErpApi, getErrorMessage } from "./lib/erp-api";
import { menuItems } from "./navigation-items";

const money = (amount: number) => `৳ ${amount.toLocaleString("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const compactMoney = (amount: number) => {
  if (amount >= 1_000_000) return `৳ ${(amount / 1_000_000).toLocaleString("en-BD", { maximumFractionDigits: 1 })}m`;
  if (amount >= 1_000) return `৳ ${(amount / 1_000).toLocaleString("en-BD", { maximumFractionDigits: 1 })}k`;
  return `৳ ${amount.toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
};

const getChartScale = (peak: number) => {
  if (peak <= 0) return 1_000;
  const roughStep = peak / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalizedStep = roughStep / magnitude;
  const step = (normalizedStep <= 1 ? 1 : normalizedStep <= 2 ? 2 : normalizedStep <= 5 ? 5 : 10) * magnitude;
  return step * 4;
};

export default function Home() {
  const [summary, setSummary] = useState<Awaited<ReturnType<ReturnType<typeof getErpApi>["getDashboardSummary"]>> | null>(null);
  const [salesOverview, setSalesOverview] = useState<Awaited<ReturnType<ReturnType<typeof getErpApi>["getSalesOverview"]>> | null>(null);
  const [chartMonth, setChartMonth] = useState("");
  const [chartLoading, setChartLoading] = useState(true);
  const [chartError, setChartError] = useState("");
  const [companyName, setCompanyName] = useState("Your Company Name");
  const [accounts, setAccounts] = useState<Array<{ id: number; name: string }>>([]);
  const [accountFilter, setAccountFilter] = useState<number | "all">();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getErpApi().getBusinessLists(), getErpApi().getCompanyProfile()])
      .then(([lists, company]) => {
        if (!active) return;
        setAccounts(lists.paymentMethods);
        setCompanyName(company.name);
      })
      .catch((cause: unknown) => { if (active) setError(getErrorMessage(cause)); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getErpApi().getDashboardSummary(accountFilter)
      .then((dashboard) => { if (active) setSummary(dashboard); })
      .catch((cause: unknown) => { if (active) setError(getErrorMessage(cause)); });
    return () => { active = false; };
  }, [accountFilter]);

  useEffect(() => {
    let active = true;
    getErpApi().getSalesOverview(chartMonth || undefined)
      .then((overview) => { if (active) setSalesOverview(overview); })
      .catch((cause: unknown) => { if (active) setChartError(getErrorMessage(cause)); })
      .finally(() => { if (active) setChartLoading(false); });
    return () => { active = false; };
  }, [chartMonth]);

  const selectedFilter = accountFilter ?? summary?.selectedAccountId ?? "all";
  const displayedMonth = chartMonth || salesOverview?.month || "";
  const monthParts = displayedMonth.split("-");
  const monthLabel = displayedMonth
    ? `${monthNames[Number(monthParts[1]) - 1]} ${monthParts[0]}`
    : "selected month";
  const maxDailySales = Math.max(0, ...(salesOverview?.dailySales.map((item) => item.amount) ?? []));
  const chartMaximum = getChartScale(maxDailySales);
  const yTicks = Array.from({ length: 5 }, (_, index) => chartMaximum * (1 - index / 4));
  const daysInMonth = salesOverview?.daysInMonth ?? 31;
  const dayTicks = [...new Set([1, 5, 10, 15, 20, 25, daysInMonth])];
  const salesPoints = (salesOverview?.dailySales ?? []).map((item) => ({
    day: item.day,
    amount: item.amount,
    x: ((item.day - 1) / Math.max(daysInMonth - 1, 1)) * 1000,
    y: 185 - (item.amount / chartMaximum) * 170,
  }));
  const salesPath = salesPoints.map((point) => `${point.x},${point.y}`).join(" ");
  const salesAreaPath = salesPoints.length
    ? `M ${salesPoints[0].x},190 L ${salesPoints.map((point) => `${point.x},${point.y}`).join(" L ")} L ${salesPoints[salesPoints.length - 1].x},190 Z`
    : "";
  const hasSales = maxDailySales > 0;
  const summaryCards = [
    { label: "Total sales", value: summary ? money(summary.totalSales) : "—", detail: "All-time sales" },
    { label: "Today's total sales", value: summary ? money(summary.todaySales) : "—", detail: "Sales recorded today" },
    { label: "Account balance", value: summary ? money(summary.netCash) : "—", detail: summary?.selectedAccountName ?? "Loading account" },
    { label: "Monthly account movement", value: summary ? money(summary.seasonCash) : "—", detail: summary?.selectedAccountName ?? "Loading account" },
  ];

  return (
    <main className="erp-shell">
      <div className="dashboard">
        <section className="main-column" aria-label="Business overview">
          <div className="page-heading">
            <div>
              <p className="eyebrow">OVERVIEW</p>
              <h1>Good morning</h1>
              <p className="page-subtitle">Here&apos;s how your business is doing today.</p>
            </div>
            <label className="day-book-date-filter">
              <span>Cash account</span>
              <select
                disabled={accounts.length === 0}
                onChange={(event) => {
                  const value = event.target.value;
                  setError("");
                  setAccountFilter(value === "all" ? "all" : Number(value));
                }}
                value={String(selectedFilter)}
              >
                <option value="all">All accounts</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>{account.name}</option>
                ))}
              </select>
            </label>
          </div>

          <section className="summary-grid" aria-label="Sales and cash summaries">
            {error && <p className="company-logo-error import-field-full" role="alert">{error}</p>}
            {summaryCards.map((card, index) => (
              <article className="summary-card" key={card.label}>
                <div className="card-topline">
                  <span>{card.label}</span>
                  <span className={`metric-icon metric-icon-${index + 1}`} aria-hidden="true">
                    {["↗", "◷", "৳", "▤"][index]}
                  </span>
                </div>
                <p className="metric-value">{card.value}</p>
                <p className="metric-detail">{card.detail}</p>
              </article>
            ))}
          </section>

          <section className="panel sales-panel" aria-labelledby="sales-heading">
            <div className="panel-heading">
              <div>
                <h2 id="sales-heading">Sales overview</h2>
                <p>Daily sales for {monthLabel}.</p>
              </div>
              <div className="sales-chart-controls">
                <span className="sales-chart-total">{salesOverview ? money(salesOverview.total) : "—"}</span>
                <label className="period-select">
                  <input
                    aria-label="Select chart month"
                    className="sales-month-input"
                    onChange={(event) => {
                      setChartLoading(true);
                      setChartError("");
                      setSalesOverview(null);
                      setChartMonth(event.target.value);
                    }}
                    type="month"
                    value={displayedMonth}
                  />
                </label>
              </div>
            </div>
            {chartError && <p className="company-logo-error" role="alert">{chartError}</p>}
            <div className="chart">
              <div className="chart-y-labels" aria-hidden="true">
                {yTicks.map((tick, index) => <span key={index}>{compactMoney(tick)}</span>)}
              </div>
              <div className="chart-plot">
                <div className="chart-gridline" /><div className="chart-gridline" />
                <div className="chart-gridline" /><div className="chart-gridline" />
                <div className="chart-gridline" />
                {!chartLoading && !chartError && hasSales && (
                  <svg
                    aria-label={`Daily sales for ${monthLabel}; total ${money(salesOverview?.total ?? 0)}`}
                    className="sales-chart-svg"
                    preserveAspectRatio="none"
                    role="img"
                    viewBox="0 0 1000 200"
                  >
                    <defs>
                      <linearGradient id="sales-chart-fill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#56a987" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#56a987" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>
                    <path d={salesAreaPath} fill="url(#sales-chart-fill)" />
                    <polyline
                      fill="none"
                      points={salesPath}
                      stroke="#56a987"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="3"
                      vectorEffect="non-scaling-stroke"
                    />
                    {salesPoints.filter((point) => point.amount > 0).map((point) => (
                      <circle cx={point.x} cy={point.y} fill="#fff" key={point.day} r="4" stroke="#398b69" strokeWidth="3">
                        <title>{`${monthLabel} ${point.day}: ${money(point.amount)}`}</title>
                      </circle>
                    ))}
                  </svg>
                )}
                {!chartLoading && (!hasSales || chartError) && (
                  <div className="chart-empty" role="status">
                    <span className="empty-chart-icon" aria-hidden="true">{chartError ? "!" : "⌁"}</span>
                    <span>{chartError ? "Sales chart could not be loaded" : `No sales recorded in ${monthLabel}`}</span>
                    <span className="chart-empty-subtitle">
                      {chartError ? "Check the database connection and try again." : "Choose another month or add a sale to see the graph."}
                    </span>
                  </div>
                )}
                {chartLoading && <div className="chart-empty" role="status">Loading sales data…</div>}
                <div className="chart-x-labels" aria-hidden="true">
                  {dayTicks.map((day) => (
                    <span
                      key={day}
                      style={{
                        left: `${((day - 1) / Math.max(daysInMonth - 1, 1)) * 100}%`,
                        transform: day === 1 ? "none" : day === daysInMonth ? "translateX(-100%)" : "translateX(-50%)",
                      }}
                    >
                      {day}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="chart-legend"><span /> Sales</div>
          </section>
        </section>

        <aside className="right-column" aria-label="Quick access and activity">
          <section className="panel quick-panel" aria-labelledby="quick-heading">
            <div className="panel-heading compact-heading">
              <div>
                <h2 id="quick-heading">Quick actions</h2>
                <p>Common tasks, all in one place.</p>
              </div>
              <span className="quick-heading-icon" aria-hidden="true">✦</span>
            </div>
            <div className="quick-actions">
              {menuItems.filter((item) => item.target !== "profile" && item.target !== "dashboard").map((item, index) => (
                <a
                  className="quick-action"
                  href={item.target === "import-paddy"
                    ? "/import-paddy"
                    : item.target === "add-sales"
                      ? "/sales"
                      : item.target === "add-purchase"
                        ? "/purchase"
                        : item.target === "add-expense"
                          ? "/expense"
                          : item.target === "payment"
                            ? "/payment"
                            : item.target === "day-book"
                              ? "/day-book"
                            : item.target === "cash-view"
                              ? "/cash-view"
                              : item.target === "hr"
                                ? "/hr"
                              : `#${item.target}`}
                  id={item.target}
                  key={item.target}
                >
                  <span className={`quick-icon quick-icon-${index + 1}`} aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                  <span className="action-arrow" aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </section>

          <section className="panel activity-panel" aria-labelledby="activity-heading">
            <div className="panel-heading compact-heading">
              <div>
                <h2 id="activity-heading">Recent activity</h2>
                <p>Your latest business updates.</p>
              </div>
              <span className="activity-dots" aria-hidden="true">•••</span>
            </div>
            <div className="activity-empty">
              <span className="activity-empty-icon" aria-hidden="true">↻</span>
              <strong>Nothing to show yet</strong>
              <span>Your recent sales and purchases will show up here.</span>
            </div>
          </section>

          <Link className="profile-card" href="/profile">
            <div className="profile-avatar">{companyName.trim().charAt(0).toUpperCase() || "Y"}</div>
            <div>
              <strong>Company profile</strong>
              <span>Business details</span>
            </div>
            <span className="profile-more" aria-hidden="true">···</span>
          </Link>
        </aside>
      </div>
    </main>
  );
}
