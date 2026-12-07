/**
 * Who runs the app and how to reach them, for the About, Privacy and Terms
 * pages. Safe for client and server: nothing secret here.
 */
export const SITE = {
  name: "Deen o Ibadat",
  team: "Team MindForge",
  /** Public contact for privacy and other questions. Replace the placeholder before launch. */
  email: "privacy@example.com",
  emailIsPlaceholder: true,
  city: "Islamabad, Pakistan",
  /** Effective date of the current Privacy Policy and Terms of Use */
  policyDate: "8 December 2026",
} as const;
