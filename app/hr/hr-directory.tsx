"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import TodayDateInput from "../import-paddy/today-date-input";
import type { EmployeeDutyEntry } from "../types/erp-api";
import { notifyActionAlert } from "../components/action-alert";

function formatDutyTime(value: string | null) {
  if (!value) return "";
  const [hours, minutes] = value.split(":").map(Number);
  return `${String(hours % 12 || 12).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
}

export default function HrDirectory() {
  const [employees, setEmployees] = useState<EmployeeDutyEntry[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingScheduleEmployeeId, setUpdatingScheduleEmployeeId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const loadEmployees = () => {
      getErpApi().listEmployees()
        .then((rows) => { if (active) setEmployees(rows); })
        .catch((cause: unknown) => { if (active) setError(getErrorMessage(cause)); })
        .finally(() => { if (active) setLoading(false); });
    };
    loadEmployees();
    const refreshTimer = window.setInterval(loadEmployees, 30000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
    };
  }, []);

  const addEmployee = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const role = String(formData.get("role") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const startDate = String(formData.get("startDate") ?? "");
    const monthlySalary = Number(formData.get("monthlySalary"));
    const rawStatus = formData.get("status");
    const status = rawStatus === "inactive" ? "inactive" : "active";

    if (!name || !role) {
      return;
    }

    setSaving(true);
    setError("");
    try {
      await getErpApi().addEmployee({ name, role, phone, address, email, startDate, monthlySalary, status });
      setEmployees(await getErpApi().listEmployees());
      setFormOpen(false);
      form.reset();
      notifyActionAlert({ type: "create", title: "Employee added", message: `${name} was added to the employee directory.` });
    } catch (cause) {
      setError(getErrorMessage(cause));
      notifyActionAlert({ type: "error", title: "Could not add employee", message: getErrorMessage(cause) });
    } finally {
      setSaving(false);
    }
  };

  const activeCount = employees.filter((employee) => employee.status === "active").length;

  const updateDutySchedule = async (event: FormEvent<HTMLFormElement>, employee: EmployeeDutyEntry) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setUpdatingScheduleEmployeeId(employee.id);
    setError("");
    try {
      await getErpApi().updateEmployeeDutySchedule({
        employeeId: employee.id,
        startTime: String(values.get("startTime") ?? ""),
        endTime: String(values.get("endTime") ?? ""),
      });
      setEmployees(await getErpApi().listEmployees());
      notifyActionAlert({ type: "update", title: "Work schedule updated", message: `${employee.name}'s schedule was saved.` });
    } catch (cause) {
      setError(getErrorMessage(cause));
      notifyActionAlert({ type: "error", title: "Could not update schedule", message: getErrorMessage(cause) });
    } finally {
      setUpdatingScheduleEmployeeId(null);
    }
  };

  return (
    <div className="import-shell">
      <main className="import-content hr-content">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <span>HR</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">♙</span>
            <div>
              <p className="import-eyebrow">PEOPLE</p>
              <h1>Human Resources</h1>
              <p className="import-subtitle">View your team and manage employee records.</p>
            </div>
          </div>
          <button
            aria-expanded={formOpen}
            className="primary-button hr-add-button"
            onClick={() => setFormOpen((isOpen) => !isOpen)}
            type="button"
          >
            <span aria-hidden="true">+</span>
            Add employee
          </button>
        </div>

        {error && <p className="company-logo-error" role="alert">{error}</p>}

        <section className="cash-metric-grid hr-metric-grid" aria-label="Employee summary">
          <article className="summary-card cash-metric-card">
            <div className="card-topline"><span>Total employees</span></div>
            <p className="metric-value">{employees.length}</p>
            <p className="metric-detail">Employee records stored on this computer</p>
          </article>
          <article className="summary-card cash-metric-card">
            <div className="card-topline"><span>Active</span></div>
            <p className="metric-value">{activeCount}</p>
            <p className="metric-detail">Currently active employees</p>
          </article>
          <article className="summary-card cash-metric-card">
            <div className="card-topline"><span>Inactive</span></div>
            <p className="metric-value">{employees.length - activeCount}</p>
            <p className="metric-detail">Inactive employee records</p>
          </article>
        </section>

        {formOpen && (
          <section className="import-form-card hr-form-card" aria-labelledby="add-employee-heading">
            <div className="form-section-heading">
              <span className="section-number">+</span>
              <div>
                <h2 id="add-employee-heading">Add employee</h2>
                <p>Enter contact details and monthly salary information.</p>
              </div>
            </div>
            <form className="import-fields-grid" onSubmit={addEmployee}>
              <label className="import-field">
                <span>Employee name <span className="required-mark">*</span></span>
                <input autoComplete="name" name="name" placeholder="Enter employee name" required />
              </label>
              <label className="import-field">
                <span>Role / position <span className="required-mark">*</span></span>
                <input name="role" placeholder="e.g. Sales assistant" required />
              </label>
              <label className="import-field">
                <span>Phone number <span className="optional-label">Optional</span></span>
                <input autoComplete="tel" name="phone" placeholder="Enter phone number" type="tel" />
              </label>
              <label className="import-field">
                <span>Email address <span className="optional-label">Optional</span></span>
                <input autoComplete="email" name="email" placeholder="name@example.com" type="email" />
              </label>
              <label className="import-field import-field-full">
                <span>Address <span className="optional-label">Optional</span></span>
                <textarea autoComplete="street-address" name="address" placeholder="Enter employee address" rows={2} />
              </label>
              <label className="import-field">
                <span>Start date <span className="required-mark">*</span></span>
                <TodayDateInput name="startDate" />
              </label>
              <label className="import-field">
                <span>Monthly salary <span className="required-mark">*</span></span>
                <div className="input-with-prefix">
                  <span>৳</span>
                  <input min="0" name="monthlySalary" placeholder="0.00" required step="0.01" type="number" />
                </div>
              </label>
              <label className="import-field">
                <span>Status <span className="required-mark">*</span></span>
                <select defaultValue="active" name="status" required>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              <div className="hr-form-actions import-field-full">
                <button className="secondary-button" onClick={() => setFormOpen(false)} type="button">
                  Cancel
                </button>
                <button className="primary-button" disabled={saving || loading} type="submit">
                  {saving ? "Saving…" : "Add employee"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="panel hr-employee-panel" aria-labelledby="employee-list-heading">
          <div className="panel-heading">
            <div>
              <h2 id="employee-list-heading">Employee list</h2>
              <p>Set daily start/end in AM/PM; duty status updates automatically from the current time.</p>
            </div>
            <span className="cash-only-badge">{employees.length} employees</span>
          </div>

          <div className="cash-table-wrap">
            <table className="cash-table hr-table">
              <thead>
                <tr>
                  <th scope="col">Employee</th>
                  <th scope="col">Role / position</th>
                  <th scope="col">Contact details</th>
                  <th scope="col">Start date</th>
                  <th scope="col">Monthly salary</th>
                  <th scope="col">Employment</th>
                  <th scope="col">Duty status</th>
                  <th scope="col">Daily duty time</th>
                  <th scope="col">Duty schedule</th>
                  <th scope="col">Ledger</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((employee) => (
                  <tr key={employee.id}>
                    <td>{employee.name}</td>
                    <td>{employee.role}</td>
                    <td>{[employee.phone, employee.email, employee.address].filter(Boolean).join(" · ") || "—"}</td>
                    <td>{employee.startDate}</td>
                    <td>৳ {employee.monthlySalary.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td>
                      <span className={`employee-status employee-status-${employee.status}`}>
                        <span />
                        {employee.status === "active" ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <span className={`employee-status employee-status-${!employee.dutyStartTime ? "not-set" : employee.isOnDuty ? "on-duty" : "off-duty"}`}>
                        <span />
                        {!employee.dutyStartTime ? "Not set" : employee.isOnDuty ? "On duty" : "Off duty"}
                      </span>
                    </td>
                    <td className="employee-duty-times">
                      <span>Start: {formatDutyTime(employee.dutyStartTime) || "—"}</span>
                      <span>End: {formatDutyTime(employee.dutyEndTime) || "—"}</span>
                    </td>
                    <td>
                      <form
                        key={`${employee.id}-${employee.dutyStartTime}-${employee.dutyEndTime}`}
                        className="employee-duty-controls"
                        onSubmit={(event) => void updateDutySchedule(event, employee)}
                      >
                        <div className="employee-duty-inputs">
                          <label>
                            <span>Start</span>
                            <input
                              autoCapitalize="characters"
                              defaultValue={formatDutyTime(employee.dutyStartTime)}
                              name="startTime"
                              pattern="[0-9]{1,2}:[0-5][0-9] ?([AaPp][Mm])"
                              placeholder="hh:mm AM/PM"
                              type="text"
                            />
                          </label>
                          <label>
                            <span>End</span>
                            <input
                              autoCapitalize="characters"
                              defaultValue={formatDutyTime(employee.dutyEndTime)}
                              name="endTime"
                              pattern="[0-9]{1,2}:[0-5][0-9] ?([AaPp][Mm])"
                              placeholder="hh:mm AM/PM"
                              type="text"
                            />
                          </label>
                        </div>
                        <button
                          className="employee-duty-button"
                          disabled={updatingScheduleEmployeeId !== null}
                          type="submit"
                        >
                          {updatingScheduleEmployeeId === employee.id ? "Saving…" : "Save schedule"}
                        </button>
                        <span className="employee-duty-help">Leave both blank to clear.</span>
                      </form>
                    </td>
                    <td><Link className="company-list-row-edit" href={`/hr/${employee.id}`}>Salary ledger</Link></td>
                  </tr>
                ))}
                {employees.length === 0 && (
                  <tr>
                    <td className="cash-empty-cell" colSpan={10}>
                      <span className="cash-empty-icon" aria-hidden="true">♙</span>
                      <strong>No employees added yet</strong>
                      <span>Add an employee to start building your team list.</span>
                      <button className="hr-empty-add" onClick={() => setFormOpen(true)} type="button">
                        Add your first employee
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="cash-data-notice">
            {loading ? "Loading employee records…" : "Employee records are stored on this computer."}
          </p>
        </section>
      </main>
    </div>
  );
}
