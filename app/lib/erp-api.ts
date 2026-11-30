export const COMPANY_PROFILE_UPDATED_EVENT = "erp:company-profile-updated";

export function getErpApi() {
  if (!window.erp) {
    throw new Error("ERP database is available only in the Electron desktop app.");
  }
  return window.erp;
}

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}
