/**
 * Public details used by the legal and support pages.
 * Fill in `contactEmail` before sharing the app outside your test group or publishing it.
 */
export const SITE = {
  appName: "Team To-Do",
  developer: "Mutaher Hossain",
  /** Shown on Privacy, Terms and Support. Leave empty to show a visible placeholder. */
  contactEmail: "",
  country: "Bangladesh",
  /** Date the current Privacy Policy and Terms took effect. */
  legalUpdated: "5 December 2026",
  version: "1.0.0",
} as const;

export const CONTACT = SITE.contactEmail || "[add your contact email in lib/site.ts]";
