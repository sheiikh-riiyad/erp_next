"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { notifyActionAlert } from "../components/action-alert";
import { useWorkspacePermissions } from "../lib/permissions";

const STORAGE_KEY = "erp-workspace-users";
const USERS_UPDATED_EVENT = "erp-workspace-users-updated";
const EMPTY_USERS_JSON = "[]";
const USER_ROLES = ["Super Admin", "Admin", "Manager", "User"] as const;

type WorkspaceUser = {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  role: string;
  passwordHash: string;
  passwordSalt: string;
};

type UserForm = {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  role: string;
  password: string;
  confirmPassword: string;
};

const emptyForm: UserForm = {
  firstName: "",
  lastName: "",
  username: "",
  email: "",
  role: "User",
  password: "",
  confirmPassword: "",
};

async function hashPassword(password: string) {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const key = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 310_000, hash: "SHA-256" },
    key,
    256,
  );
  const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return { passwordHash: hex(new Uint8Array(bits)), passwordSalt: hex(salt) };
}

function subscribeToUsers(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(USERS_UPDATED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(USERS_UPDATED_EVENT, onChange);
  };
}

function getUsersSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY_USERS_JSON;
  } catch {
    return EMPTY_USERS_JSON;
  }
}

function parseUsers(snapshot: string): WorkspaceUser[] {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item, index): WorkspaceUser[] => {
      if (!item || typeof item !== "object") return [];
      if (typeof item.id === "string" && typeof item.firstName === "string"
        && typeof item.lastName === "string" && typeof item.username === "string"
        && typeof item.email === "string" && typeof item.passwordHash === "string"
        && typeof item.passwordSalt === "string") {
        return [{ ...item, role: typeof item.role === "string" ? item.role : "User" } as WorkspaceUser];
      }
      if (typeof item.id === "string" && typeof item.name === "string" && typeof item.email === "string") {
        const [firstName = "", ...lastNames] = item.name.trim().split(/\s+/);
        const emailUsername = item.email.split("@")[0]?.trim();
        return [{
          id: item.id,
          firstName,
          lastName: lastNames.join(" "),
          username: emailUsername || `user${index + 1}`,
          email: item.email,
          role: typeof item.role === "string" && USER_ROLES.includes(item.role as (typeof USER_ROLES)[number])
            ? item.role
            : "User",
          passwordHash: "",
          passwordSalt: "",
        }];
      }
      return [];
    });
  } catch {
    return [];
  }
}

export default function UserManager() {
  const permissions = useWorkspacePermissions();
  const snapshot = useSyncExternalStore(subscribeToUsers, getUsersSnapshot, () => EMPTY_USERS_JSON);
  const users = parseUsers(snapshot);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<UserForm>(emptyForm);
  const [error, setError] = useState("");
  const editingUser = users.find((user) => user.id === editingId);
  const passwordRequired = !editingId || !editingUser?.passwordHash || !editingUser.passwordSalt;
  const assignableRoles: readonly string[] = permissions.canManageUsers
    ? USER_ROLES
    : permissions.role === "admin" ? ["Manager", "User"] as const : ["User"] as const;

  const openCreateForm = () => {
    if (!permissions.canCreateUser) return;
    setEditingId(null);
    setDraft(emptyForm);
    setError("");
    setFormOpen(true);
  };

  const openEditForm = (user: WorkspaceUser) => {
    if (!permissions.canManageUsers) return;
    setEditingId(user.id);
    setDraft({
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      email: user.email,
      role: user.role,
      password: "",
      confirmPassword: "",
    });
    setError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setDraft(emptyForm);
    setError("");
  };

  const saveUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editingId && !permissions.canManageUsers) {
      setError("Only a Super Admin can edit existing user accounts.");
      return;
    }
    if (!editingId && !permissions.canCreateUser) {
      setError("Your role cannot create users.");
      return;
    }
    const userDetails = {
      firstName: draft.firstName.trim(),
      lastName: draft.lastName.trim(),
      username: draft.username.trim(),
      email: draft.email.trim(),
      role: draft.role,
    };
    const duplicateUsername = users.some((user) => (
      user.id !== editingId && user.username.toLocaleLowerCase() === userDetails.username.toLocaleLowerCase()
    ));
    const duplicateEmail = users.some((user) => (
      user.id !== editingId && user.email.toLocaleLowerCase() === userDetails.email.toLocaleLowerCase()
    ));
    if (duplicateUsername || duplicateEmail) {
      const message = duplicateUsername ? "That username is already in use." : "A user with this email address already exists.";
      setError(message);
      notifyActionAlert({ type: "error", title: "User details need attention", message });
      return;
    }
    const existingUser = users.find((user) => user.id === editingId);
    if (!assignableRoles.includes(userDetails.role as (typeof assignableRoles)[number])) {
      setError("Your role cannot assign that permission level.");
      return;
    }
    if (editingId && existingUser?.role === "Super Admin" && userDetails.role !== "Super Admin"
      && !users.some((user) => user.id !== editingId && user.role === "Super Admin")) {
      setError("Keep at least one Super Admin account in this workspace.");
      return;
    }
    const passwordRequired = !editingId || !existingUser?.passwordHash || !existingUser.passwordSalt;
    if (passwordRequired && draft.password.length < 8) {
      setError("Password must be at least 8 characters.");
      notifyActionAlert({ type: "error", title: "Password is too short", message: "Use at least 8 characters for the password." });
      return;
    }
    if (draft.password && draft.password.length < 8) {
      setError("Password must be at least 8 characters.");
      notifyActionAlert({ type: "error", title: "Password is too short", message: "Use at least 8 characters for the password." });
      return;
    }
    if (draft.password !== draft.confirmPassword) {
      setError("Password and confirmation do not match.");
      notifyActionAlert({ type: "error", title: "Passwords do not match", message: "Enter the same password in both password fields." });
      return;
    }

    try {
      const credentials = draft.password
        ? await hashPassword(draft.password)
        : { passwordHash: existingUser?.passwordHash ?? "", passwordSalt: existingUser?.passwordSalt ?? "" };
      const nextUser = {
        id: editingId ?? crypto.randomUUID(),
        ...userDetails,
        ...credentials,
      };
      const nextUsers = editingId
        ? users.map((user) => (user.id === editingId ? nextUser : user))
        : [...users, nextUser];
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUsers));
      window.dispatchEvent(new Event(USERS_UPDATED_EVENT));
      closeForm();
      notifyActionAlert({ type: editingId ? "update" : "create", title: editingId ? "User updated" : "User created", message: `${userDetails.firstName} ${userDetails.lastName} was ${editingId ? "updated" : "added"} successfully.` });
    } catch {
      setError("Could not securely save this user in the browser.");
      notifyActionAlert({ type: "error", title: "Could not save user", message: "Please try again." });
    }
  };

  const deleteUser = (user: WorkspaceUser) => {
    if (!permissions.canManageUsers) return;
    if (user.role === "Super Admin" && !users.some((item) => item.id !== user.id && item.role === "Super Admin")) {
      setError("You cannot remove the last Super Admin account.");
      return;
    }
    if (!window.confirm(`Remove ${user.firstName} ${user.lastName} from this user list?`)) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(users.filter((item) => item.id !== user.id)));
      window.dispatchEvent(new Event(USERS_UPDATED_EVENT));
      setError("");
      notifyActionAlert({ type: "delete", title: "User removed", message: `${user.firstName} ${user.lastName} was removed successfully.` });
    } catch {
      setError("Could not update users in this browser.");
      notifyActionAlert({ type: "error", title: "Could not remove user", message: "The user list could not be updated. Please try again." });
    }
  };

  return (
    <div className="import-shell">
      <main className="import-content user-management-page">
        <nav className="import-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <Link href="/profile">Company Profile</Link>
          <span aria-hidden="true">/</span>
          <span>Users</span>
        </nav>

        <div className="import-page-heading">
          <div className="import-title-group">
            <span className="import-title-icon" aria-hidden="true">◎</span>
            <div>
              <p className="import-eyebrow">WORKSPACE</p>
              <h1>Users</h1>
              <p className="import-subtitle">Create and edit user profiles for this workspace.</p>
            </div>
          </div>
          {!formOpen && permissions.canCreateUser && (
            <button className="primary-button user-add-button" onClick={openCreateForm} type="button">
              <span aria-hidden="true">+</span> Add user
            </button>
          )}
        </div>

        <div className="import-notice" role="note">
          <span className="notice-icon" aria-hidden="true">i</span>
          <p>User accounts and roles control which workspace actions are available. Passwords are saved as salted hashes on this computer.</p>
        </div>

        {!formOpen && error && <p className="company-logo-error" role="alert">{error}</p>}

        {formOpen ? (
          <section className="user-edit-card" aria-labelledby="user-form-title">
            <div className="user-settings-section-heading">
              <div>
                <p className="import-eyebrow">USER PROFILE</p>
                <h2 id="user-form-title">{editingId ? "Edit user" : "Create user"}</h2>
                <p>Enter the user’s name, username, email, and password.</p>
              </div>
            </div>
            <form className="user-profile-form" onSubmit={saveUser}>
              <div className="import-fields-grid">
                <label className="import-field">
                  <span>First name <span className="required-mark">*</span></span>
                  <input
                    autoComplete="given-name"
                    autoFocus
                    maxLength={80}
                    name="firstName"
                    onChange={(event) => setDraft((current) => ({ ...current, firstName: event.target.value }))}
                    placeholder="Enter first name"
                    required
                    value={draft.firstName}
                  />
                </label>
                <label className="import-field">
                  <span>Last name <span className="required-mark">*</span></span>
                  <input
                    autoComplete="family-name"
                    maxLength={80}
                    name="lastName"
                    onChange={(event) => setDraft((current) => ({ ...current, lastName: event.target.value }))}
                    placeholder="Enter last name"
                    required
                    value={draft.lastName}
                  />
                </label>
              </div>
              <div className="import-fields-grid">
                <label className="import-field">
                  <span>Username <span className="required-mark">*</span></span>
                  <input
                    autoComplete="username"
                    maxLength={50}
                    name="username"
                    onChange={(event) => setDraft((current) => ({ ...current, username: event.target.value }))}
                    placeholder="Choose a username"
                    required
                    value={draft.username}
                  />
                </label>
                <label className="import-field">
                  <span>Email address <span className="required-mark">*</span></span>
                  <input
                    autoComplete="email"
                    maxLength={254}
                    name="email"
                    onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
                    placeholder="name@example.com"
                    required
                    type="email"
                    value={draft.email}
                  />
                </label>
              </div>
              <label className="import-field">
                <span>Password {editingId && !passwordRequired ? <span className="optional-label">Optional</span> : <span className="required-mark">*</span>}</span>
                <input
                  autoComplete="new-password"
                  maxLength={128}
                  minLength={8}
                  name="password"
                  onChange={(event) => setDraft((current) => ({ ...current, password: event.target.value }))}
                  placeholder={editingId && !passwordRequired ? "Leave blank to keep the current password" : "At least 8 characters"}
                  required={passwordRequired}
                  type="password"
                  value={draft.password}
                />
                {editingId && !passwordRequired && <small>Leave blank to keep the current password, or enter a new one.</small>}
              </label>
              <label className="import-field">
                <span>Confirm password {!passwordRequired && !draft.password ? <span className="optional-label">Optional</span> : <span className="required-mark">*</span>}</span>
                <input
                  autoComplete="new-password"
                  maxLength={128}
                  minLength={passwordRequired || draft.password ? 8 : undefined}
                  name="confirmPassword"
                  onChange={(event) => setDraft((current) => ({ ...current, confirmPassword: event.target.value }))}
                  placeholder="Re-enter password"
                  required={passwordRequired || Boolean(draft.password)}
                  type="password"
                  value={draft.confirmPassword}
                />
              </label>
              <label className="import-field">
                <span>Role <span className="required-mark">*</span></span>
                <select
                  name="role"
                  onChange={(event) => setDraft((current) => ({ ...current, role: event.target.value }))}
                  required
                  value={draft.role}
                >
                  {assignableRoles.map((role) => <option key={role} value={role}>{role}</option>)}
                </select>
              </label>
              {error && <p className="company-logo-error" role="alert">{error}</p>}
              <div className="user-profile-actions">
                <button className="secondary-button" onClick={closeForm} type="button">Cancel</button>
                <button className="primary-button" type="submit">{editingId ? "Save changes" : "Create user"}</button>
              </div>
            </form>
          </section>
        ) : (
          <section className="user-list-card" aria-labelledby="user-list-title">
            <div className="user-settings-section-heading">
              <div>
                <h2 id="user-list-title">Workspace users</h2>
                <p>{users.length} {users.length === 1 ? "user" : "users"}</p>
              </div>
            </div>
            {users.length === 0 ? (
              <div className="user-list-empty">
                <span className="company-setup-icon" aria-hidden="true">◎</span>
                <h3>No users added yet</h3>
                <p>Create a user profile to add someone to this list.</p>
                {permissions.canCreateUser && <button className="secondary-button" onClick={openCreateForm} type="button">Create first user</button>}
              </div>
            ) : (
              <div className="user-list-table-wrap">
                <table className="user-list-table">
                  <thead>
                    <tr><th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id}>
                        <td data-label="Name"><strong>{user.firstName} {user.lastName}</strong></td>
                        <td data-label="Username">{user.username}</td>
                        <td data-label="Email">{user.email}</td>
                        <td data-label="Role">{user.role}</td>
                        <td className="user-list-actions">
                          {permissions.canManageUsers ? <><button className="secondary-button" onClick={() => openEditForm(user)} type="button">Edit</button><button className="user-delete-button" onClick={() => deleteUser(user)} type="button">Remove</button></> : <span className="cash-only-badge">View only</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
