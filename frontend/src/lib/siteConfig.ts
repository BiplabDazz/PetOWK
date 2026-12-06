export const SITE_CONFIG = {
  orgName: (import.meta.env.VITE_ORG_NAME ?? "").trim() || "Your Organization",
  contactEmail: (import.meta.env.VITE_CONTACT_EMAIL ?? "").trim() || "support@example.com",
  researchEmail: (import.meta.env.VITE_RESEARCH_EMAIL ?? "").trim() || "research@example.com",
  officeAddress:
    (import.meta.env.VITE_OFFICE_ADDRESS ?? "").trim() ||
    "123 Open Source Way, Suite 100, Your City, Country",
  officeHours:
    (import.meta.env.VITE_OFFICE_HOURS ?? "").trim() || "Monday - Friday 09:00 - 17:00 UTC",
  appDomain: (import.meta.env.VITE_APP_DOMAIN ?? "").trim() || "example.com",
  adminRequestDomain: (import.meta.env.VITE_ADMIN_REQUEST_DOMAIN ?? "").trim().toLowerCase(),
  defaultProfileId: (import.meta.env.VITE_DEFAULT_PROFILE_ID ?? "").trim() || "demo-profile",
} as const;

const envFlag = (value: string | undefined) => (value ?? "").trim().toLowerCase() === "true";

// Optional server integrations not included in the core open-source backend are disabled by default
// so the frontend does not emit failing 404 requests or mislead users.
export const INTEGRATIONS = {
  billing: envFlag(import.meta.env.VITE_ENABLE_BILLING),
  contact: envFlag(import.meta.env.VITE_ENABLE_CONTACT_API),
  blog: envFlag(import.meta.env.VITE_ENABLE_BLOG_API),
  passwordReset: envFlag(import.meta.env.VITE_ENABLE_PASSWORD_RESET),
  adminAccessRequests:
    envFlag(import.meta.env.VITE_ENABLE_ADMIN_ACCESS_REQUESTS) &&
    Boolean(SITE_CONFIG.adminRequestDomain),
} as const;
