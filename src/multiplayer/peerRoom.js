import Peer from "peerjs";
import { TURN_CREDENTIALS } from "./turnConfig.js";

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I — easy to read aloud/type
const PEER_PREFIX = "ludotheque-v1-"; // namespaced so we don't collide with unrelated apps on the shared public broker

/**
 * PeerJS's own default only configures a STUN server (Google's public one), with
 * NO TURN relay. STUN alone can only establish a direct connection when at least
 * one side is behind a simple ("cone") NAT — it fails outright behind the
 * symmetric NATs and restrictive firewalls common on mobile data and many
 * corporate/public Wi-Fi networks, with no fallback. That's very plausibly why
 * joining a room could fail: two people testing from different networks (e.g.
 * one on Wi-Fi, one on cellular) is exactly the scenario STUN-only breaks on.
 *
 * These add a TURN relay as a fallback: when a direct route can't be found,
 * traffic relays through the TURN server instead of failing. The TURN
 * credentials come from turnConfig.js if the app owner has set up their own
 * free account (see that file) — otherwise this falls back to Open Relay
 * Project's shared public demo credentials, which work but are used by
 * countless unrelated projects across the internet sharing the same free
 * quota, so they can occasionally be exhausted by traffic that has nothing to
 * do with this app. Several STUN servers are included too (not just Google's)
 * so a direct connection has more than one provider to succeed through.
 */
const TURN_USER = TURN_CREDENTIALS?.username || "openrelayproject";
const TURN_PASS = TURN_CREDENTIALS?.credential || "openrelayproject";
const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" },
  { urls: "stun:openrelay.metered.ca:80" },
  { urls: "turn:openrelay.metered.ca:80", username: TURN_USER, credential: TURN_PASS },
  { urls: "turn:openrelay.metered.ca:443", username: TURN_USER, credential: TURN_PASS },
  { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: TURN_USER, credential: TURN_PASS },
];
const PEER_OPTIONS = { debug: 0, config: { iceServers: ICE_SERVERS } };
// TURN relay negotiation is slower than a direct STUN connection, so allow more time
// before giving up compared to the old STUN-only 12s window.
const CONNECT_TIMEOUT_MS = 20000;

function cleanName(raw) {
  const n = String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, 14);
  return n || null;
}

function generateCode(length = 4) {
  let code = "";
  for (let i = 0; i < length; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return code;
}

/**
 * Creates a room: this device becomes the host. Returns { code, getState, send, close }.
 * Supports multiple simultaneous guests (star topology): the host is the single
 * source of truth and broadcasts every update to all connected guests, applying
 * incoming messages one at a time in the order received — since JS is
 * single-threaded this can never interleave two updates mid-write, so several
 * people acting at the same moment can't silently overwrite each other.
 *
 * Each newly-connected guest is told its own connection order via a unicast
 * `{type:'__welcome__', guestIndex}` message (0 for the first guest, 1 for the
 * second, ...) sent only to THAT connection — this lets the caller assign seats
 * deterministically instead of guessing from timing, which is what caused a real
 * bug in the 2-player version.
 *
 * `maxGuests` caps how many guests may connect (e.g. totalPlayers - 1); extra
 * connection attempts are closed immediately.
 */
export function createHost({ initialState, reducer, maxGuests = 1, onState, onGuestCountChange, hostName = null, onNames }) {
  let state = initialState;
  let conns = [];
  // Pseudos travel beside the game state, never inside it, so every game gets them for free.
  // names[0] is the host, names[1 + guestIndex] each guest (null until they announce one).
  let names = [cleanName(hostName)];

  function pushNames() {
    // Two players with the same pseudo get " 2", " 3"… so they can still be told apart.
    const seen = {};
    const unique = names.map((n) => {
      if (!n) return n;
      const key = n.toLowerCase();
      seen[key] = (seen[key] || 0) + 1;
      return seen[key] === 1 ? n : `${n.slice(0, 12)} ${seen[key]}`;
    });
    onNames?.(unique);
    conns.forEach((c) => {
      if (c.open) c.send({ type: "names", names: unique });
    });
  }

  function broadcast() {
    onState(state);
    conns.forEach((c) => {
      if (c.open) c.send({ type: "state", state });
    });
  }

  function applyMessage(msg) {
    const next = reducer(state, msg);
    if (next === state) return;
    state = next;
    broadcast();
  }

  return new Promise((resolve, reject) => {
    function attempt(attemptsLeft) {
      const code = generateCode();
      const peer = new Peer(PEER_PREFIX + code, PEER_OPTIONS);
      let settled = false;

      const failTimer = setTimeout(() => {
        if (!settled) {
          peer.destroy();
          reject(new Error("timeout"));
        }
      }, CONNECT_TIMEOUT_MS);

      peer.on("open", () => {
        clearTimeout(failTimer);
        settled = true;
        peer.on("connection", (c) => {
          if (conns.length >= maxGuests) {
            c.on("open", () => c.close());
            return;
          }
          const guestIndex = conns.length;
          conns.push(c);
          c.on("data", (msg) => {
            if (msg && msg.type === "__name__") {
              names[1 + guestIndex] = cleanName(msg.name);
              pushNames();
              return;
            }
            applyMessage(msg);
          });
          c.on("open", () => {
            c.send({ type: "__welcome__", guestIndex });
            c.send({ type: "state", state });
            pushNames();
            onGuestCountChange?.(conns.filter((x) => x.open).length);
          });
          c.on("close", () => {
            conns = conns.filter((x) => x !== c);
            onGuestCountChange?.(conns.filter((x) => x.open).length);
          });
        });
        resolve({
          code,
          getState: () => state,
          send: (msg) => applyMessage(msg),
          setHostName: (n) => {
            names[0] = cleanName(n);
            pushNames();
          },
          close: () => peer.destroy(),
        });
      });

      peer.on("error", (err) => {
        if (settled) return;
        clearTimeout(failTimer);
        if (err.type === "unavailable-id" && attemptsLeft > 0) {
          peer.destroy();
          attempt(attemptsLeft - 1);
        } else {
          settled = true;
          reject(err);
        }
      });
    }
    attempt(5);
  });
}

/**
 * Joins an existing room by code. Returns { guestIndex, send, close }.
 * This device is a guest: it never mutates its own view of the state directly —
 * it sends action messages to the host and waits for the host to broadcast back
 * the updated, authoritative state. `guestIndex` (assigned by the host) tells the
 * caller this connection's order, used to pick a stable seat.
 */
export function joinHost({ code, onState, onDisconnected, guestName = null, onNames }) {
  return new Promise((resolve, reject) => {
    const peer = new Peer(PEER_OPTIONS);
    let resolved = false;
    let guestIndex = null;

    const failTimer = setTimeout(() => {
      if (!resolved) {
        peer.destroy();
        reject(new Error("timeout"));
      }
    }, CONNECT_TIMEOUT_MS);

    peer.on("open", () => {
      const conn = peer.connect(PEER_PREFIX + code.toUpperCase(), { reliable: true });

      conn.on("data", (msg) => {
        if (msg.type === "__welcome__") {
          guestIndex = msg.guestIndex;
          if (cleanName(guestName)) conn.send({ type: "__name__", name: guestName });
          if (!resolved) {
            resolved = true;
            clearTimeout(failTimer);
            resolve({
              guestIndex,
              send: (m) => conn.send(m),
              setGuestName: (n) => conn.send({ type: "__name__", name: n }),
              close: () => peer.destroy(),
            });
          }
        } else if (msg.type === "state") {
          onState(msg.state);
        } else if (msg.type === "names") {
          onNames?.(msg.names);
        }
      });

      conn.on("close", () => onDisconnected?.());
      conn.on("error", () => {
        if (!resolved) {
          resolved = true;
          clearTimeout(failTimer);
          reject(new Error("connection-failed"));
        } else {
          onDisconnected?.();
        }
      });
    });

    peer.on("error", (err) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(failTimer);
        reject(err);
      }
    });
  });
}
