"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

export default function LicenseActivationForm() {
  const router = useRouter();
  const [productCode, setProductCode] = useState("");
  const [licenseCode, setLicenseCode] = useState("");
  const [message, setMessage] = useState("Loading license details…");
  const [messageType, setMessageType] = useState<"info" | "error" | "success">("info");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    window.erp?.getLicenseStatus().then((status) => {
      if (cancelled) return;
      setProductCode(status.productCode);
      setMessage(status.active ? "License is active. Opening sign in…" : status.message);
      if (status.active) router.replace("/login");
    }).catch(() => {
      if (!cancelled) {
        setMessageType("error");
        setMessage("Could not read this device’s license information. Restart the app and try again.");
      }
    });
    return () => { cancelled = true; };
  }, [router]);

  const copyProductCode = async () => {
    try {
      await navigator.clipboard.writeText(productCode);
      setMessageType("success");
      setMessage("Device code copied. Send it to your license provider.");
    } catch {
      setMessageType("error");
      setMessage("Could not copy the device code. Select and copy it manually.");
    }
  };

  const activate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!window.erp) {
      setMessageType("error");
      setMessage("License activation is available in the desktop app.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const result = await window.erp.activateLicense(licenseCode);
      if (!result.ok) {
        setMessageType("error");
        setMessage(result.message || "License activation failed.");
        return;
      }
      setMessageType("success");
      setMessage("License activated. Opening sign in…");
      router.replace("/login");
    } catch {
      setMessageType("error");
      setMessage("License activation failed. Check the code and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-card license-card">
        <section className="login-brand-panel" aria-label="ERP Workspace">
          <div className="login-brand">
            <span className="login-brand-mark" aria-hidden="true">T</span>
            <span>ERP Workspace</span>
          </div>
          <div className="login-brand-copy">
            <p className="login-brand-eyebrow">DEVICE ACTIVATION</p>
            <h2>One quick step before you begin.</h2>
            <p>Your license is checked on this device and stays protected in your local workspace.</p>
          </div>
          <p className="login-brand-footer">Simple tools for thoughtful work.</p>
        </section>

        <section className="login-form-panel" aria-labelledby="license-heading">
          <div className="login-form-wrap">
            <p className="login-eyebrow">WORKSPACE LICENSE</p>
            <h1 id="license-heading">Activate this device</h1>
            <p className="login-intro">Copy the device code to your license provider, then paste the signed license code below.</p>

            <div className="login-field">
              <span>Device code</span>
              <div className="license-product-code-row">
                <input aria-label="Device code" readOnly value={productCode} />
                <button className="license-copy-button" disabled={!productCode} onClick={copyProductCode} type="button">Copy</button>
              </div>
            </div>

            <form className="login-form license-form" onSubmit={activate}>
              <label className="login-field" htmlFor="license-code">
                <span>License code</span>
                <textarea
                  autoCapitalize="off"
                  autoComplete="off"
                  className="license-code-input"
                  id="license-code"
                  onChange={(event) => setLicenseCode(event.target.value)}
                  placeholder="Paste the signed license code"
                  required
                  spellCheck={false}
                  value={licenseCode}
                />
              </label>
              <button className="login-submit" disabled={busy || !productCode} type="submit">
                {busy ? "Activating…" : "Activate license"}
              </button>
            </form>

            {message && <p className={`login-preview-message license-message-${messageType}`} role={messageType === "error" ? "alert" : "status"}>{message}</p>}
            <p className="license-expiry-hint">License codes are tied to this device and expire on the date provided with the license.</p>
          </div>
        </section>
      </div>
      <p className="login-page-caption">ERP Workspace · Business management made clear</p>
    </main>
  );
}
