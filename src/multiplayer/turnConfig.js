/**
 * Optional: your OWN free TURN relay credentials, for more reliable online
 * multiplayer than the shared public demo ones used as a fallback below.
 *
 * Why this matters: the app's built-in fallback TURN credentials
 * (username: "openrelayproject") are PUBLIC demo credentials, copy-pasted into
 * thousands of tutorials and small projects across the internet. Everyone
 * using them shares the same free monthly quota — if a "on n'arrive pas à se
 * rejoindre" (can't connect) report happens on a network that genuinely needs
 * a TURN relay (common on mobile data, some public Wi-Fi), and that shared
 * quota happens to be exhausted by unrelated traffic elsewhere at that
 * moment, the connection fails with no way to tell the difference from any
 * other network problem.
 *
 * Getting your own free credentials (~5 minutes, no credit card needed for
 * this scale of use):
 *   1. Go to https://www.metered.ca/tools/openrelay/ (the same service, run
 *      by Metered.ca) and click through to create a free account.
 *   2. In the dashboard, open "TURN Server Credentials" — it gives you a
 *      personal username/password pair and a set of server URLs.
 *   3. Paste them below. Leave as `null` to keep using the shared fallback
 *      (works fine much of the time — only matters on networks that need TURN).
 *
 * Like the Firebase config, these values aren't secret — TURN credentials are
 * designed to be used from client-side code; the account's usage cap is what
 * actually protects it, not hiding this file.
 */
export const TURN_CREDENTIALS = null;
// Example once you have your own:
// export const TURN_CREDENTIALS = {
//   username: "your-username-here",
//   credential: "your-password-here",
// };
