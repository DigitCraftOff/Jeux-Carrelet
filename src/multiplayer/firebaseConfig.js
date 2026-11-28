/**
 * Fill this in with YOUR OWN Firebase project's config before quick-match will work.
 *
 * How to get it (free, no credit card needed for this — the "Spark" plan covers
 * this kind of small-scale matchmaking traffic with room to spare):
 *   1. Go to https://console.firebase.google.com, sign in, "Add project" (name it
 *      anything, e.g. "ludotheque").
 *   2. In the project, click the "</>" (web app) icon to register a web app.
 *      Skip Firebase Hosting if it's offered — you're already hosting elsewhere.
 *   3. Copy the `firebaseConfig` object it shows you and paste its values below.
 *   4. In the left sidebar, go to Build → Realtime Database → "Create Database".
 *      Choose any region. Start in **test mode** to begin with (rules below
 *      lock it down properly once quick-match is confirmed to work) — test
 *      mode is fine short-term but do apply the rules in matchmaking.js's
 *      comment block before sharing the app widely.
 *
 * These values are NOT secret — Firebase's security model is enforced by the
 * Database Rules (see matchmaking.js), not by hiding this config. It's normal
 * and expected for this to be visible in client-side code.
 */
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};

export const firebaseConfigured = firebaseConfig.apiKey !== "YOUR_API_KEY";
