// Invitation links: https://…/?jeu=uno&salon=ABCD — scanned from a QR code or tapped in a message.
const KEY = "ludo:invite";

/** Where each game keeps its "which mode am I in" flag, so an invite can open straight on "salon privé". */
export const MODE_KEYS = {
  yams: "yams:mode:v2",
  tarot: "tarot:mode",
  belote: "belote:mode",
  rami: "rami:mode",
  skyjo: "skyjo:topMode",
  uno: "uno:topMode",
  skipbo: "skipbo:mode",
  president: "president:topMode",
  puissance4: "puissance4:mode",
  morpion: "morpion:mode",
  dames: "dames:mode",
  timesup: "timesup:mode",
  petitbac: "petitbac:mode",
};

let currentGame = null;
export const setCurrentGame = (id) => { currentGame = id; };

export function captureInviteFromUrl() {
  try {
    const p = new URLSearchParams(window.location.search);
    const game = p.get("jeu");
    const code = (p.get("salon") || "").toUpperCase().slice(0, 4);
    if (game && MODE_KEYS[game] && code.length === 4) {
      sessionStorage.setItem(KEY, JSON.stringify({ game, code }));
      localStorage.setItem(MODE_KEYS[game], JSON.stringify("online"));
      localStorage.setItem("ludo:screen", JSON.stringify(game));
    }
    if (p.has("jeu") || p.has("salon")) window.history.replaceState(null, "", window.location.pathname);
  } catch { /* storage blocked: the invite is simply ignored */ }
}

export function getInvite() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}
export function clearInvite() {
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}
export function inviteLink(code) {
  if (!currentGame || !code) return null;
  return `${window.location.origin}/?jeu=${currentGame}&salon=${code}`;
}
