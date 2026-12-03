"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

const USERS_KEY = "erp-workspace-users";
const USERS_UPDATED_EVENT = "erp-workspace-users-updated";

async function hashPassword(password: string) {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const key = await window.crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 310_000, hash: "SHA-256" }, key, 256,
  );
  const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return { passwordHash: toHex(new Uint8Array(bits)), passwordSalt: toHex(salt) };
}

export default function SuperAdminSetupPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const createSuperAdmin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const values = new FormData(event.currentTarget);
    const firstName = String(values.get("firstName") ?? "").trim();
    const lastName = String(values.get("lastName") ?? "").trim();
    const username = String(values.get("username") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const confirmPassword = String(values.get("confirmPassword") ?? "");

    if (!firstName || !lastName || !username) {
      setError("Enter your first name, last name, and username.");
      return;
    }
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(USERS_KEY) ?? "[]");
      const users = Array.isArray(stored) ? stored : [];
      if (users.some((user) => user && typeof user === "object"
        && typeof user.role === "string" && user.role.toLocaleLowerCase() === "super admin")) {
        router.replace("/login");
        return;
      }
      if (users.some((user) => user && typeof user === "object"
        && typeof user.username === "string" && user.username.toLocaleLowerCase() === username.toLocaleLowerCase())) {
        setError("That username is already in use. Choose another one.");
        return;
      }

      const credentials = await hashPassword(password);
      users.push({
        id: window.crypto.randomUUID(),
        firstName,
        lastName,
        username,
        email,
        role: "Super Admin",
        ...credentials,
      });
      window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
      window.dispatchEvent(new Event(USERS_UPDATED_EVENT));
      router.replace("/login");
    } catch {
      setError("Could not save the administrator account. Check app storage and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-card">
        <section className="login-brand-panel" aria-label="ERP Workspace">
          <div className="login-brand"><span className="login-brand-mark" aria-hidden="true">T</span><span>ERP Workspace</span></div>
          <div className="login-brand-copy">
            <p className="login-brand-eyebrow">FIRST TIME SETUP</p>
            <h2>Set up your workspace owner.</h2>
            <p>Create the Super Admin account that will manage this workspace.</p>
          </div>
          <p className="login-brand-footer">Simple tools for thoughtful work.</p>
        </section>

        <section className="login-form-panel" aria-labelledby="setup-heading">
          <div className="login-form-wrap">
            <Link className="login-mobile-brand" href="/setup"><span className="login-brand-mark" aria-hidden="true">T</span>ERP Workspace</Link>
            <p className="login-eyebrow">SUPER ADMIN</p>
            <h1 id="setup-heading">Create your administrator</h1>
            <p className="login-intro">This account will have full access to workspace settings and users.</p>

            <form className="login-form" onSubmit={createSuperAdmin}>
              <div className="import-fields-grid">
                <label className="login-field"><span>First name</span><input autoComplete="given-name" maxLength={80} name="firstName" required /></label>
                <label className="login-field"><span>Last name</span><input autoComplete="family-name" maxLength={80} name="lastName" required /></label>
              </div>
              <label className="login-field"><span>Username</span><input autoComplete="username" maxLength={50} name="username" required /></label>
              <label className="login-field"><span>Email address <small>(optional)</small></span><input autoComplete="email" maxLength={254} name="email" type="email" /></label>
              <label className="login-field"><span>Password</span><input autoComplete="new-password" minLength={8} maxLength={128} name="password" required type="password" /></label>
              <label className="login-field"><span>Confirm password</span><input autoComplete="new-password" minLength={8} maxLength={128} name="confirmPassword" required type="password" /></label>
              {error && <p className="login-preview-message login-preview-message-error" role="alert">{error}</p>}
              <button className="login-submit" disabled={busy} type="submit">{busy ? "Creating account…" : "Create Super Admin"}<span aria-hidden="true"> →</span></button>
            </form>
            <p className="login-form-footer">After setup, sign in with the username and password you created.</p>
          </div>
        </section>
      </div>
      <p className="login-page-caption">ERP Workspace · Business management made clear</p>
    </main>
  );
}
