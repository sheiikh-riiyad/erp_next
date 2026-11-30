"use client";

import { Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import ErpNavigation from "./erp-navigation";
import ActionAlertHost from "./action-alert-host";

const USERS_KEY = "erp-workspace-users";
const SESSION_KEY = "erp-auth-session";
const USERS_UPDATED_EVENT = "erp-workspace-users-updated";
const INITIAL_ACCOUNT_CREATED_KEY = "erp-initial-account-v2-created";

let initialAccountSetup: Promise<void> | null = null;

type AuthStatus = "checking" | "public" | "setup" | "authenticated";

function readUserState() {
  try {
    const users: unknown = JSON.parse(window.localStorage.getItem(USERS_KEY) ?? "[]");
    if (!Array.isArray(users)) return { hasUsers: false, sessionValid: false };
    if (users.length === 0) return { hasUsers: false, sessionValid: false };

    const session: unknown = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "null");
    if (!session || typeof session !== "object") return { hasUsers: true, sessionValid: false };
    const user = users.find((item) => item && typeof item === "object" && item.id === session.id);
    return { hasUsers: true, sessionValid: Boolean(user && user.username === session.username) };
  } catch {
    return { hasUsers: false, sessionValid: false };
  }
}

function ensureInitialAccount() {
  if (initialAccountSetup) return initialAccountSetup;

  initialAccountSetup = Promise.resolve().then(() => {
    try {
      if (window.localStorage.getItem(INITIAL_ACCOUNT_CREATED_KEY) === "true") return;

      const storedUsers: unknown = JSON.parse(window.localStorage.getItem(USERS_KEY) ?? "[]");
      const users = Array.isArray(storedUsers) ? storedUsers : [];
      const existingAccountIndex = users.findIndex((user) => user && typeof user === "object"
        && typeof user.username === "string" && user.username.toLocaleLowerCase() === "sheikh.riyad");
      const seededAccount = {
          ...(existingAccountIndex >= 0 ? users[existingAccountIndex] : {}),
          id: existingAccountIndex >= 0 ? users[existingAccountIndex].id : "initial-super-admin-sheikh-riyad",
          firstName: "Sheikh",
          lastName: "Riyad",
          username: "sheikh.riyad",
          email: existingAccountIndex >= 0 && typeof users[existingAccountIndex].email === "string" ? users[existingAccountIndex].email : "",
          role: "Super Admin",
          passwordSalt: "417be2b561095f2b8cc652aba4a004a9",
          passwordHash: "1aa44636eea778dc8510f23c2a07dd2669706bd1f485b5e94bace5dd18319966",
        };
      const nextUsers = existingAccountIndex >= 0
        ? users.map((user, index) => index === existingAccountIndex ? seededAccount : user)
        : [...users, seededAccount];
      window.localStorage.setItem(USERS_KEY, JSON.stringify(nextUsers));
      window.dispatchEvent(new Event(USERS_UPDATED_EVENT));
      window.localStorage.setItem(INITIAL_ACCOUNT_CREATED_KEY, "true");
    } catch {
      // Keep the normal first-user setup available if browser storage is unavailable.
    }
  });

  return initialAccountSetup;
}

export default function AuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [status, setStatus] = useState<AuthStatus>("checking");

  useEffect(() => {
    const checkAccess = async () => {
      let licenseActive = true;
      try {
        if (window.erp?.getLicenseStatus) {
          const license = await window.erp.getLicenseStatus();
          licenseActive = license.active;
        }
      } catch {
        licenseActive = false;
      }

      if (pathname === "/license") {
        if (licenseActive) {
          router.replace("/login");
          setStatus("checking");
        } else {
          setStatus("public");
        }
        return;
      }

      if (!licenseActive) {
        router.replace("/license");
        setStatus("checking");
        return;
      }

      await ensureInitialAccount();
      const { hasUsers, sessionValid } = readUserState();
      if (pathname === "/login") {
        setStatus("public");
      } else if (!hasUsers && pathname === "/user") {
        setStatus("setup");
      } else if (sessionValid) {
        setStatus("authenticated");
      } else if (!hasUsers) {
        router.replace("/login");
        setStatus("checking");
      } else {
        router.replace("/login");
        setStatus("checking");
      }
    };

    checkAccess();
    window.addEventListener(USERS_UPDATED_EVENT, checkAccess);
    window.addEventListener("storage", checkAccess);
    const licenseTimer = window.setInterval(checkAccess, 60_000);
    return () => {
      window.removeEventListener(USERS_UPDATED_EVENT, checkAccess);
      window.removeEventListener("storage", checkAccess);
      window.clearInterval(licenseTimer);
    };
  }, [pathname, router]);

  const accessGranted = status === "public" || status === "setup" || status === "authenticated";
  const showNavigation = status === "authenticated" && pathname !== "/login";

  return (
    <>
      {showNavigation && <Suspense fallback={null}><ErpNavigation /></Suspense>}
      <ActionAlertHost />
      <div
        aria-hidden={!accessGranted}
        className={accessGranted ? "auth-route-content" : "auth-route-content auth-route-content-locked"}
      >
        {children}
      </div>
      {!accessGranted && (
        <div className="auth-loading" role="status" aria-live="polite">
          <span className="auth-loading-spinner" aria-hidden="true" />
          <span>Checking sign-in…</span>
        </div>
      )}
    </>
  );
}
