"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { COMPANY_PROFILE_UPDATED_EVENT, getErpApi, getErrorMessage } from "../lib/erp-api";
import { notifyActionAlert } from "../components/action-alert";
import { useWorkspacePermissions } from "../lib/permissions";

type CompanyDetails = {
  name: string;
  address: string;
  contact: string;
  email: string;
  logo: string;
};

const initialDetails: CompanyDetails = {
  name: "Your Company Name",
  address: "",
  contact: "",
  email: "",
  logo: "",
};

export default function CompanyProfileOverview() {
  const permissions = useWorkspacePermissions();
  const [company, setCompany] = useState(initialDetails);
  const [draft, setDraft] = useState(initialDetails);
  const [editing, setEditing] = useState(false);
  const [logoError, setLogoError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getErpApi().getCompanyProfile()
      .then((profile) => {
        if (!active) return;
        const details = {
          name: profile.name,
          address: profile.address,
          contact: profile.phone,
          email: profile.email,
          logo: profile.logoDataUrl,
        };
        setCompany(details);
        setDraft(details);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(getErrorMessage(error));
      });
    return () => { active = false; };
  }, []);

  const openEditor = () => {
    if (!permissions.canEditEntry) return;
    setDraft(company);
    setLogoError("");
    setEditing(true);
  };

  const updateLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === "string") {
        setDraft((currentDraft) => ({ ...currentDraft, logo: result }));
        setLogoError("");
      }
    };
    reader.onerror = () => {
      setLogoError("Could not read the selected image. Please try another file.");
    };
    reader.readAsDataURL(file);
  };

  const saveCompany = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!permissions.canEditEntry) return;
    const details = {
      ...draft,
      name: draft.name.trim(),
      address: draft.address.trim(),
      contact: draft.contact.trim(),
      email: draft.email.trim(),
    };
    setSaving(true);
    setLoadError("");
    try {
      const saved = await getErpApi().updateCompanyProfile({
        name: details.name,
        address: details.address,
        phone: details.contact,
        email: details.email,
        logoDataUrl: details.logo,
      });
      const persistedDetails = {
        name: saved.name,
        address: saved.address,
        contact: saved.phone,
        email: saved.email,
        logo: saved.logoDataUrl,
      };
      setCompany(persistedDetails);
      setDraft(persistedDetails);
      window.dispatchEvent(new CustomEvent(COMPANY_PROFILE_UPDATED_EVENT, { detail: saved.name }));
      setEditing(false);
      notifyActionAlert({ type: "update", title: "Company profile updated", message: "Your company details were saved successfully." });
    } catch (error) {
      setLoadError(getErrorMessage(error));
      notifyActionAlert({ type: "error", title: "Could not save company profile", message: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className="company-profile-overview" aria-labelledby="company-profile-heading">
        <div className="company-profile-picture">
          {company.logo
            ? <Image alt={`${company.name} logo`} height={150} src={company.logo} unoptimized width={150} />
            : <span>{company.name.trim().charAt(0).toUpperCase() || "Y"}</span>}
          <small>Company logo</small>
        </div>
        <div className="company-profile-details">
          <div className="company-profile-title-row">
            <div>
              <p className="import-eyebrow">COMPANY</p>
              <h2 id="company-profile-heading">{company.name || "Company name not set"}</h2>
            </div>
            {permissions.canEditEntry && <button className="secondary-button company-edit-button" onClick={openEditor} type="button">
              <span aria-hidden="true">✎</span>
              Edit company details
            </button>}
          </div>
          <div className="company-contact-grid">
            <div>
              <span className="company-detail-icon" aria-hidden="true">⌖</span>
              <div>
                <strong>Address</strong>
                <span>{company.address || "Not added yet"}</span>
              </div>
            </div>
            <div>
              <span className="company-detail-icon" aria-hidden="true">☎</span>
              <div>
                <strong>Contact</strong>
                <span>{company.contact || "Not added yet"}</span>
              </div>
            </div>
            <div>
              <span className="company-detail-icon" aria-hidden="true">@</span>
              <div>
                <strong>Email</strong>
                <span>{company.email || "Not added yet"}</span>
              </div>
            </div>
          </div>
          {loadError && <p className="company-logo-error" role="alert">{loadError}</p>}
          <p className="company-profile-note">Company details are stored on this computer.</p>
        </div>
      </section>

      {editing && (
        <div
          className="erp-modal-backdrop"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setEditing(false);
            }
          }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setEditing(false);
            }
          }}
          role="presentation"
        >
          <section
            aria-labelledby="company-details-modal-title"
            aria-modal="true"
            className="erp-modal"
            role="dialog"
          >
            <div className="erp-modal-header">
              <div>
                <p className="import-eyebrow">COMPANY PROFILE</p>
                <h2 id="company-details-modal-title">Edit company details</h2>
                <p>Update your company identity and contact information.</p>
              </div>
              <button
                aria-label="Close dialog"
                className="erp-modal-close"
                onClick={() => setEditing(false)}
                type="button"
              >
                ×
              </button>
            </div>

            <form className="erp-modal-form" onSubmit={saveCompany}>
              <div className="company-logo-editor">
                <div className="company-profile-picture company-profile-picture-small">
                  {draft.logo
                    ? <Image alt="Selected company logo preview" height={100} src={draft.logo} unoptimized width={100} />
                    : <span>{draft.name.trim().charAt(0).toUpperCase() || "Y"}</span>}
                  <small>Logo preview</small>
                </div>
                <label className="import-field">
                  <span>Company logo <span className="optional-label">Optional</span></span>
                  <input accept="image/*" name="companyLogo" onChange={updateLogo} type="file" />
                </label>
              </div>
              {logoError && <p className="company-logo-error" role="alert">{logoError}</p>}
              {loadError && <p className="company-logo-error" role="alert">{loadError}</p>}

              <label className="import-field">
                <span>Company name <span className="required-mark">*</span></span>
                <input
                  autoComplete="organization"
                  autoFocus
                  name="companyName"
                  onChange={(event) => setDraft((currentDraft) => ({
                    ...currentDraft,
                    name: event.target.value,
                  }))}
                  required
                  value={draft.name}
                />
              </label>
              <label className="import-field">
                <span>Address <span className="optional-label">Optional</span></span>
                <textarea
                  autoComplete="street-address"
                  name="address"
                  onChange={(event) => setDraft((currentDraft) => ({
                    ...currentDraft,
                    address: event.target.value,
                  }))}
                  placeholder="Enter your company address"
                  rows={2}
                  value={draft.address}
                />
              </label>
              <div className="import-fields-grid">
                <label className="import-field">
                  <span>Contact number <span className="optional-label">Optional</span></span>
                  <input
                    autoComplete="tel"
                    name="contact"
                    onChange={(event) => setDraft((currentDraft) => ({
                      ...currentDraft,
                      contact: event.target.value,
                    }))}
                    placeholder="Enter phone number"
                    type="tel"
                    value={draft.contact}
                  />
                </label>
                <label className="import-field">
                  <span>Email address <span className="optional-label">Optional</span></span>
                  <input
                    autoComplete="email"
                    name="email"
                    onChange={(event) => setDraft((currentDraft) => ({
                      ...currentDraft,
                      email: event.target.value,
                    }))}
                    placeholder="name@company.com"
                    type="email"
                    value={draft.email}
                  />
                </label>
              </div>
              <div className="erp-modal-footer">
                <button className="secondary-button" onClick={() => setEditing(false)} type="button">
                  Cancel
                </button>
                <button className="primary-button" disabled={saving} type="submit">
                  {saving ? "Saving…" : "Save company details"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
