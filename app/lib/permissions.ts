"use client";

import { useSyncExternalStore } from "react";

export type WorkspaceRole = "super admin" | "admin" | "manager" | "user";
export type WorkspacePermission = "createEntry" | "editEntry" | "deleteEntry" | "createUser" | "manageUsers";

const SESSION_KEY = "erp-auth-session";
const SESSION_UPDATED_EVENT = "erp-auth-session-updated";
const rolePermissions: Record<WorkspaceRole, readonly WorkspacePermission[]> = {
  "super admin": ["createEntry", "editEntry", "deleteEntry", "createUser", "manageUsers"],
  admin: ["createEntry", "editEntry", "createUser"],
  manager: ["createEntry", "createUser"],
  user: ["createEntry"],
};

function normalizeRole(value: unknown): WorkspaceRole {
  if (typeof value !== "string") return "user";
  const role = value.trim().toLocaleLowerCase();
  return role === "super admin" || role === "admin" || role === "manager" ? role : "user";
}

function getRoleSnapshot(): WorkspaceRole {
  try {
    const session: unknown = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "null");
    return session && typeof session === "object"
      ? normalizeRole((session as Record<string, unknown>).role)
      : "user";
  } catch {
    return "user";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(SESSION_UPDATED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SESSION_UPDATED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useWorkspacePermissions() {
  const role = useSyncExternalStore<WorkspaceRole>(subscribe, getRoleSnapshot, () => "user");
  const allowed = rolePermissions[role];
  return {
    role,
    canCreateEntry: allowed.includes("createEntry"),
    canEditEntry: allowed.includes("editEntry"),
    canDeleteEntry: allowed.includes("deleteEntry"),
    canCreateUser: allowed.includes("createUser"),
    canManageUsers: allowed.includes("manageUsers"),
  };
}

export function canCreateUserForRole(role: unknown) {
  const normalized = normalizeRole(role);
  return rolePermissions[normalized].includes("createUser");
}
