"use client";

import { Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import ErpNavigation from "./erp-navigation";
import ActionAlertHost from "./action-alert-host";
import { canCreateUserForRole } from "../lib/permissions";

const USERS_KEY = "erp-workspace-users";
const SESSION_KEY = "erp-auth-session";
const SESSION_UPDATED_EVENT = "erp-auth-session-updated";
const USERS_UPDATED_EVENT = "erp-workspace-users-updated";

type AuthStatus = "checking" | "public" | "setup" | "authenticated";
type StoredUser = { id?: unknown; username?: unknown; role?: unknown };

function isStoredUser(value: unknown): value is StoredUser {
  return Boolean(value && typeof value === "object");
}

function readUserState() {
  try {
    const users: unknown = JSON.parse(window.localStorage.getItem(USERS_KEY) ?? "[]");
    if (!Array.isArray(users)) return { hasSuperAdmin: false, sessionValid: false, role: "user" };
    const hasSuperAdmin = users.some((item): item is StoredUser => isStoredUser(item)
      && typeof item.role === "string" && item.role.toLocaleLowerCase() === "super admin");

    const session: unknown = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "null");
    if (!session || typeof session !== "object") return { hasSuperAdmin, sessionValid: false, role: "user" };
    const sessionRecord = session as Record<string, unknown>;
    const user = users.find((item): item is StoredUser => isStoredUser(item) && item.id === sessionRecord.id);
    const sessionValid = Boolean(user && user.username === sessionRecord.username);
    if (sessionValid && typeof user?.role === "string" && user.role !== sessionRecord.role) {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...sessionRecord, role: user.role }));
      window.dispatchEvent(new Event(SESSION_UPDATED_EVENT));
    }
    return { hasSuperAdmin, sessionValid, role: sessionValid && typeof user?.role === "string" ? user.role : "user" };
  } catch {
    return { hasSuperAdmin: false, sessionValid: false, role: "user" };
  }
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

      const { hasSuperAdmin, sessionValid, role } = readUserState();
      if (!hasSuperAdmin) {
        if (pathname === "/setup") {
          setStatus("setup");
        } else {
          router.replace("/setup");
          setStatus("checking");
        }
        return;
      }

      if (pathname === "/setup") {
        router.replace("/login");
        setStatus("checking");
        return;
      }
      if (pathname === "/user" && sessionValid && !canCreateUserForRole(role)) {
        router.replace("/");
        setStatus("checking");
        return;
      }
      if (pathname === "/login") {
        setStatus("public");
      } else if (sessionValid) {
        setStatus("authenticated");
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
