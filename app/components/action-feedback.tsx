import Link from "next/link";

type ActionFeedbackProps = {
  type?: "create" | "update" | "delete";
  title: string;
  message: string;
  href?: string;
  hrefLabel?: string;
  dismissLabel?: string;
  onDismiss?: () => void;
};

export default function ActionFeedback({
  type = "create",
  title,
  message,
  href,
  hrefLabel = "View records",
  dismissLabel = "Dismiss",
  onDismiss,
}: ActionFeedbackProps) {
  return (
    <section className={`action-feedback action-feedback-${type} import-field-full`} role="status">
      <span className="action-feedback-icon" aria-hidden="true">✓</span>
      <div className="action-feedback-content">
        <strong>{title}</strong>
        <p>{message}</p>
        <div className="action-feedback-actions">
          {href && <Link href={href}>{hrefLabel}</Link>}
          {onDismiss && <button onClick={onDismiss} type="button">{dismissLabel}</button>}
        </div>
      </div>
    </section>
  );
}
