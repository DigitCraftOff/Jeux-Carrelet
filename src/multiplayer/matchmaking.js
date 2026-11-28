/**
 * Random matchmaking ("Partie rapide"): pairs two strangers together for a given
 * game, then hands off to the exact same PeerJS room-code connection everything
 * else in the app already uses — matchmaking only replaces how the room CODE
 * gets shared (a database instead of a person typing it in), nothing else.
 *
 * ## Firebase Realtime Database security rules
 * Once quick-match is confirmed working in test mode, replace the database
 * rules (Firebase console → Realtime Database → Rules) with this so strangers
 * can only touch the matchmaking queue and nothing else:
 *
 * {
 *   "rules": {
 *     "matchmaking": {
 *       "$gameId": {
 *         "waiting": { ".read": true, ".write": true },
 *         "matches": { ".read": true, ".write": true }
 *       }
 *     },
 *     ".read": false,
 *     ".write": false
 *   }
 * }
 *
 * ## How the pairing works
 * 1. Look for someone else already waiting for this game.
 * 2. If found: try to atomically claim them (Firebase transaction — only one
 *    of two players racing for the same stranger can win). Winner creates the
 *    PeerJS room and becomes host; the room code is written back for the
 *    claimed player to pick up.
 * 3. If not found (or the claim race was lost): post your own waiting ticket
 *    and listen for someone else to claim you, then join as guest once a room
 *    code appears.
 * 4. Tickets clean up on match, on give-up, and automatically on disconnect
 *    (tab closed, connection dropped) via Firebase's onDisconnect hook.
 */
import { initializeApp, getApps } from "firebase/app";
import { getDatabase, ref, push, set, remove, onValue, onDisconnect, runTransaction, serverTimestamp, get } from "firebase/database";
import { firebaseConfig, firebaseConfigured } from "./firebaseConfig.js";
import { createHost, joinHost } from "./peerRoom.js";

function getDb() {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  return getDatabase(app);
}

/**
 * Finds a random opponent for `gameId`. Returns { promise, cancel }:
 * `promise` resolves to a connection identical in shape to createHost()/
 * joinHost()'s result — { code, send, getState, close, amHost } — once matched.
 * `cancel()` stops searching and removes this player's waiting ticket, for a
 * "Cancel search" button in the UI.
 *
 * `onStatus(status)` is called with 'searching' | 'matched' as the process
 * progresses, so the UI can show a "Recherche d'un adversaire…" state.
 */
export function findRandomMatch({ gameId, initialState, reducer, maxGuests = 1, onState, onGuestCountChange, onStatus, onDisconnected, playerName = null, onNames }) {
  if (!firebaseConfigured) {
    return { promise: Promise.reject(new Error("not-configured")), cancel: () => {} };
  }
  const db = getDb();
  const waitingRef = ref(db, `matchmaking/${gameId}/waiting`);

  let cancelled = false;
  let myTicketRef = null;

  async function tryClaimSomeone() {
    const snap = await get(waitingRef);
    if (!snap.exists()) return null;
    const entries = Object.keys(snap.val()).sort(); // push() keys sort chronologically — oldest first
    for (const ticketId of entries) {
      if (cancelled) return "cancelled";
      const matchRef = ref(db, `matchmaking/${gameId}/matches/${ticketId}`);
      const result = await runTransaction(matchRef, (current) => {
        if (current !== null) return; // someone else already claimed this one — abort
        return { claiming: true, roomCode: null };
      });
      if (result.committed) {
        // Won the race for this opponent. Become host.
        const conn = await createHost({ initialState, reducer, maxGuests, onState, onGuestCountChange, hostName: playerName, onNames });
        await set(matchRef, { claiming: true, roomCode: conn.code });
        await remove(ref(db, `matchmaking/${gameId}/waiting/${ticketId}`));
        return { conn };
      }
      // Lost the race (someone else claimed it a moment earlier) — try the next candidate.
    }
    return null;
  }

  const promise = new Promise((resolve, reject) => {
    async function postOwnTicketAndWait() {
      myTicketRef = push(waitingRef);
      await set(myTicketRef, { createdAt: serverTimestamp() });
      onDisconnect(myTicketRef).remove();
      onStatus?.("searching");

      const myMatchRef = ref(db, `matchmaking/${gameId}/matches/${myTicketRef.key}`);
      const unsubscribe = onValue(myMatchRef, async (snap) => {
        const data = snap.val();
        if (!data || !data.roomCode || cancelled) return;
        unsubscribe();
        try {
          const conn = await joinHost({ code: data.roomCode, onState, onDisconnected, guestName: playerName, onNames });
          await remove(myTicketRef);
          await remove(myMatchRef);
          resolve({ ...conn, amHost: false });
        } catch (e) {
          reject(e);
        }
      });
    }

    (async () => {
      try {
        onStatus?.("searching");
        const claimed = await tryClaimSomeone();
        if (cancelled) return;
        if (claimed && claimed !== "cancelled") {
          onStatus?.("matched");
          resolve({ code: claimed.conn.code, send: claimed.conn.send, getState: claimed.conn.getState, setHostName: claimed.conn.setHostName, close: claimed.conn.close, amHost: true });
          return;
        }
        await postOwnTicketAndWait();
      } catch (e) {
        reject(e);
      }
    })();
  });

  const cancel = () => {
    cancelled = true;
    if (myTicketRef) remove(myTicketRef);
  };

  return { promise, cancel };
}
