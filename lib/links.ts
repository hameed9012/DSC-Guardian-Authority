/**
 * External destinations used across the site.
 *
 * NOTE: the Google Form URLs below are the public "viewform" links, derived from
 * the form IDs. The `/edit` URLs are the *editor* and must never be published.
 * If a form was published via Send → Link, replace these with that exact URL
 * (it usually looks like /forms/d/e/1FAIpQLS.../viewform).
 */
export const LINKS = {
  discord: "https://discord.gg/bRyMvkWSn8",
  parp: "https://discord.gg/parp",
  contactForm:
    "https://docs.google.com/forms/d/1j3KSEKmmF_XJGMDWuZYM-N2c8VOsb_PvktzQ9nrjPYU/viewform",
  // Native on-site form (writes straight to the orders table) — replaced the Google Form.
  securityRequestForm: "/request",
  sunsetCredit: "https://devforum.roblox.com/t/morning-sunset-showcase/606407",
} as const;
