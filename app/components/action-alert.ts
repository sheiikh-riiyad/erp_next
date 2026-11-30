export type ActionAlert = {
  type: "create" | "update" | "delete" | "error" | "info";
  title: string;
  message: string;
  href?: string;
  hrefLabel?: string;
};

export const ACTION_ALERT_EVENT = "erp:action-alert";

export function notifyActionAlert(alert: ActionAlert) {
  window.dispatchEvent(new CustomEvent<ActionAlert>(ACTION_ALERT_EVENT, { detail: alert }));
}
