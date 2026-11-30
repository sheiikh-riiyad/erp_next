"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";

type Screen = "login" | "forgot";
const USERS_KEY = "erp-workspace-users";
const SESSION_KEY = "erp-auth-session";
const USERS_UPDATED_EVENT = "erp-workspace-users-updated";

type LoginUser = {
  id: string;
  username: string;
  passwordHash: string;
  passwordSalt: string;
  role: string;
};

function fromHex(value: string) {
  if (!/^(?:[0-9a-f]{2})+$/i.test(value)) return null;
  const pairs = value.match(/.{2}/g);
  if (!pairs) return null;
  return new Uint8Array(pairs.map((pair) => Number.parseInt(pair, 16)));
}

async function passwordMatches(password: string, saltHex: string, expectedHex: string) {
  const salt = fromHex(saltHex);
  const expected = fromHex(expectedHex);
  if (!salt || !expected) return false;

  const key = await window.crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const result = new Uint8Array(await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 310_000, hash: "SHA-256" },
    key,
    256,
  ));
  if (result.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < result.length; index += 1) difference |= result[index] ^ expected[index];
  return difference === 0;
}

function readUsers(): LoginUser[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(USERS_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((user): user is LoginUser => user && typeof user === "object"
      && typeof user.id === "string" && typeof user.username === "string"
      && typeof user.passwordHash === "string" && typeof user.passwordSalt === "string"
      && typeof user.role === "string");
  } catch {
    return [];
  }
}

function subscribeToUsers(onChange: () => void) {
  window.addEventListener(USERS_UPDATED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(USERS_UPDATED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getSetupSnapshot() {
  return readUsers().length === 0;
}

export default function LoginScreen() {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "info">("info");
  const setupAvailable = useSyncExternalStore(subscribeToUsers, getSetupSnapshot, () => false);

  const submitLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const username = String(values.get("username") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const user = readUsers().find((account) => account.username.toLocaleLowerCase() === username.toLocaleLowerCase());

    let credentialsMatch = false;
    try {
      credentialsMatch = Boolean(user?.passwordHash && user.passwordSalt
        && await passwordMatches(password, user.passwordSalt, user.passwordHash));
    } catch {
      setMessage("Sign-in could not be checked. Please restart the app and try again.");
      return;
    }

    if (!credentialsMatch) {
      setMessageType("error");
      setMessage("Username or password is incorrect. Check your details and try again.");
      return;
    }

    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, username: user.username, role: user.role }));
    router.replace("/");
    window.setTimeout(() => {
      void window.erp?.checkForUpdateAfterLogin().catch((error: unknown) => {
        console.warn("Unable to check for app updates after sign-in:", error);
      });
    }, 500);
  };

  const submitRecoveryPreview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessageType("info");
    setMessage("The recovery screen is ready. Password recovery will be connected in the next step.");
  };

  const openScreen = (nextScreen: Screen) => {
    setScreen(nextScreen);
    setMessage("");
    setMessageType("info");
  };

  return (
    <main className="login-page">
      <div className="login-card">
        <section className="login-brand-panel" aria-label="ERP Workspace">
          <div className="login-brand">
            <span className="login-brand-mark" aria-hidden="true">T</span>
            <span>ERP Workspace</span>
          </div>
          <div className="login-brand-copy">
            <p className="login-brand-eyebrow">YOUR BUSINESS, IN ONE PLACE</p>
            <h2>Good work starts with a clear view.</h2>
            <p>Sign in to manage daily activity, records, and your team from one workspace.</p>
          </div>
          <div className="login-brand-decoration" aria-hidden="true">
            <span className="login-orbit login-orbit-one" />
            <span className="login-orbit login-orbit-two" />
            <span className="login-decoration-card">
              <span className="login-decoration-icon">✓</span>
              <span><strong>Workspace</strong><small>Ready when you are</small></span>
              <i />
            </span>
          </div>
          <p className="login-brand-footer">Simple tools for thoughtful work.</p>
        </section>

        <section className="login-form-panel" aria-labelledby="login-heading">
          <div className="login-form-wrap">
            <Link className="login-mobile-brand" href="/login">
              <span className="login-brand-mark" aria-hidden="true">T</span>
              ERP Workspace
            </Link>

            {screen === "login" ? (
              <>
                <p className="login-eyebrow">WORKSPACE ACCESS</p>
                <h1 id="login-heading">Welcome back</h1>
                <p className="login-intro">Enter your username and password to continue.</p>

                <form className="login-form" onSubmit={submitLogin}>
                  <label className="login-field">
                    <span>Username</span>
                    <input autoComplete="username" name="username" placeholder="Enter your username" required />
                  </label>
                  <label className="login-field">
                    <span>Password</span>
                    <span className="login-password-wrap">
                      <input
                        autoComplete="current-password"
                        name="password"
                        placeholder="Enter your password"
                        required
                        type={showPassword ? "text" : "password"}
                      />
                      <button
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="login-password-toggle"
                        onClick={() => setShowPassword((visible) => !visible)}
                        type="button"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </span>
                  </label>
                  <div className="login-form-options">
                    <span />
                    <button className="login-text-button" onClick={() => openScreen("forgot")} type="button">Forgot password?</button>
                  </div>
                  <button className="login-submit" type="submit">Sign in <span aria-hidden="true">→</span></button>
                </form>
                {setupAvailable && <p className="login-setup-link">First time here? <Link href="/user">Set up the first user</Link></p>}
              </>
            ) : (
              <>
                <button className="login-back-button" onClick={() => openScreen("login")} type="button">
                  <span aria-hidden="true">←</span> Back to sign in
                </button>
                <p className="login-eyebrow">ACCOUNT RECOVERY</p>
                <h1 id="login-heading">Forgot your password?</h1>
                <p className="login-intro">Enter the username or email address linked to your account.</p>

                <form className="login-form" onSubmit={submitRecoveryPreview}>
                  <label className="login-field">
                    <span>Username or email</span>
                    <input autoComplete="username" name="account" placeholder="Username or email address" required />
                  </label>
                  <button className="login-submit" type="submit">Continue <span aria-hidden="true">→</span></button>
                </form>
                <div className="login-recovery-note">
                  <span aria-hidden="true">i</span>
                  <p>Password recovery is not connected yet. Ask a workspace admin to update your password.</p>
                </div>
              </>
            )}

            {message && <p className={`login-preview-message login-preview-message-${messageType}`} role={messageType === "error" ? "alert" : "status"}>{message}</p>}
            <p className="login-form-footer">Protected workspace access <span aria-hidden="true">·</span> ERP Workspace</p>
          </div>
        </section>
      </div>
      <p className="login-page-caption">© ERP Workspace · Business management made clear</p>
    </main>
  );
}
