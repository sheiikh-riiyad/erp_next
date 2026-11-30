"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ACTION_ALERT_EVENT } from "./action-alert";
import type { ActionAlert } from "./action-alert";

type ActiveAlert = ActionAlert & { id: number };

export default function ActionAlertHost() {
  const [alert, setAlert] = useState<ActiveAlert | null>(null);

  useEffect(() => {
    let nextId = 0;
    let timer: number | undefined;
    const handleAlert = (event: Event) => {
      const detail = (event as CustomEvent<ActionAlert>).detail;
      if (!detail) return;
      if (timer !== undefined) window.clearTimeout(timer);
      const id = ++nextId;
      setAlert({ ...detail, id });
      timer = window.setTimeout(() => setAlert(null), 7000);
    };
    window.addEventListener(ACTION_ALERT_EVENT, handleAlert);
    return () => {
      window.removeEventListener(ACTION_ALERT_EVENT, handleAlert);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  if (!alert) return null;
  const error = alert.type === "error";
  const icon = alert.type === "create" ? "+" : alert.type === "update" ? "↻" : alert.type === "delete" ? "−" : error ? "!" : "i";

  return (
    <div
      className={`action-alert action-alert-${alert.type}`}
      key={alert.id}
      role={error ? "alert" : "status"}
      aria-live={error ? "assertive" : "polite"}
    >
      <span aria-hidden="true" className="action-alert-icon">{icon}</span>
      <div className="action-alert-copy">
        <strong>{alert.title}</strong>
        <span>{alert.message}</span>
        {alert.href && <Link href={alert.href}>{alert.hrefLabel ?? "View details"}</Link>}
      </div>
      <button aria-label="Close alert" className="action-alert-close" onClick={() => setAlert(null)} type="button">
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
