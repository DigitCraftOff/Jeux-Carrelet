import { useState, useRef, useCallback, useEffect } from "react";
import { clearInvite } from "./invite.js";
import { useProfileName } from "../hooks/useProfileName.js";

/**
 * Turns a raw PeerJS/connection error into a message that actually says what
 * went wrong, instead of one fixed generic string regardless of cause — this
 * matters both so the person sees an accurate next step, and so if they report
 * "it says X" back, that X actually narrows down the real failure instead of
 * always reading the same generic line no matter what broke.
 */
function explainPeerError(e) {
  const type = e?.type || e?.message || "";
  const map = {
    "peer-unavailable": "Aucun salon ne correspond à ce code. Vérifie qu'il est bien écrit et que l'hôte n'a pas quitté l'écran du salon.",
    network: "Impossible d'établir la connexion réseau. Si vous êtes sur des réseaux différents (wifi/4G), réessaie — ça met parfois un instant à passer par le relais.",
    "server-error": "Le service de connexion (PeerJS) est momentanément indisponible. Réessaie dans une minute.",
    "socket-error": "La connexion au service de mise en relation a échoué. Vérifie ta connexion internet.",
    "socket-closed": "La connexion au service de mise en relation a été coupée en cours de route. Réessaie.",
    disconnected: "Déconnecté du service de mise en relation. Réessaie.",
    "browser-incompatible": "Ce navigateur ne supporte pas la connexion pair-à-pair utilisée ici. Essaie avec Chrome, Safari ou Firefox à jour.",
    "unavailable-id": "Ce code de salon est déjà pris, réessaie.",
    "invalid-id": "Code de salon invalide.",
    timeout: "La connexion a pris trop de temps et a été abandonnée. Réessaie — si ça persiste, vous êtes peut-être sur des réseaux qui bloquent ce type de connexion.",
    webrtc: "Erreur de connexion directe entre les deux appareils (WebRTC). Réessaie ; si ça persiste sur ce réseau, essaie depuis un autre wifi ou en 4G.",
  };
  const friendly = map[type] || "La connexion a échoué pour une raison inconnue.";
  return `${friendly} (détail technique : ${type || "aucun"})`;
}

/**
 * status: 'idle' | 'creating' | 'joining' | 'connected' | 'error'
 * PeerJS (WebRTC) is loaded lazily — it never adds weight to the main app bundle
 * for people who never open online mode.
 *
 * `initialState` and `reducer(state, message)` define the game's own shared state
 * shape and how messages mutate it. `maxGuests` (host only) caps how many other
 * devices may join (e.g. totalPlayers - 1) — irrelevant when joining.
 *
 * Exposes both `guestConnected` (true if at least one guest is connected — kept
 * for 2-player games like Yam's) and `guestCount` (for games with more seats).
 * `guestIndex` is only meaningful after joining as a guest: the host assigns it
 * deterministically (0 for the first guest, 1 for the second, ...), so seat
 * assignment never depends on which device happens to click a button first.
 */
export function useOnlineRoom({ initialState, reducer, maxGuests = 1 }) {
  const [status, setStatus] = useState("idle");
  const [code, setCode] = useState(null);
  const [roomData, setRoomData] = useState(null);
  const [error, setError] = useState(null);
  const [guestCount, setGuestCount] = useState(0);
  const [guestIndex, setGuestIndex] = useState(null);
  const [profileName] = useProfileName();
  const [playerNames, setPlayerNames] = useState([]);
  const nameRef = useRef(profileName);
  nameRef.current = profileName;
  const connRef = useRef(null);
  const quickMatchCancelRef = useRef(null);

  useEffect(() => {
    return () => {
      connRef.current?.close();
      quickMatchCancelRef.current?.();
    };
  }, []);

  async function create() {
    setStatus("creating");
    setError(null);
    try {
      const { createHost } = await import("./peerRoom.js");
      const conn = await createHost({
        initialState,
        reducer,
        maxGuests,
        onState: (state) => setRoomData(state),
        onGuestCountChange: (n) => setGuestCount(n),
        hostName: nameRef.current,
        onNames: setPlayerNames,
      });
      connRef.current = conn;
      setPlayerNames([nameRef.current || null]);
      setCode(conn.code);
      setRoomData(conn.getState());
      setStatus("connected");
      return conn.code;
    } catch (e) {
      setError(explainPeerError(e));
      setStatus("error");
      return null;
    }
  }

  async function join(roomCode) {
    setStatus("joining");
    setError(null);
    try {
      const { joinHost } = await import("./peerRoom.js");
      const conn = await joinHost({
        code: roomCode,
        guestName: nameRef.current,
        onNames: setPlayerNames,
        onState: (state) => setRoomData(state),
        onDisconnected: () => {
          setError("La connexion avec l'hôte a été coupée.");
          setStatus("error");
        },
      });
      connRef.current = conn;
      clearInvite();
      setCode(roomCode.toUpperCase());
      setGuestIndex(conn.guestIndex);
      setGuestCount(1);
      setStatus("connected");
      return true;
    } catch (e) {
      setError(explainPeerError(e));
      setStatus("error");
      return false;
    }
  }

  async function quickMatch(gameId) {
    setStatus("creating");
    setError(null);
    try {
      const { findRandomMatch } = await import("./matchmaking.js");
      const { promise, cancel } = findRandomMatch({
        gameId,
        initialState,
        reducer,
        maxGuests,
        onState: (state) => setRoomData(state),
        onGuestCountChange: (n) => setGuestCount(n),
        playerName: nameRef.current,
        onNames: setPlayerNames,
        onStatus: (s) => setStatus(s === "searching" ? "searching" : "creating"),
        onDisconnected: () => {
          setError("La connexion avec l'autre joueur a été coupée.");
          setStatus("error");
        },
      });
      quickMatchCancelRef.current = cancel;
      const conn = await promise;
      connRef.current = conn;
      if (conn.amHost) {
        setPlayerNames((cur) => (cur.length ? cur : [nameRef.current || null]));
        setCode(conn.code);
        setRoomData(conn.getState());
      } else {
        setGuestIndex(conn.guestIndex ?? 0);
        setGuestCount(1);
      }
      setStatus("connected");
      return conn.amHost;
    } catch (e) {
      setError(e.message === "not-configured" ? "La partie rapide n'est pas encore configurée pour cette appli (Firebase manquant)." : explainPeerError(e));
      setStatus("error");
      return null;
    }
  }

  function cancelQuickMatch() {
    quickMatchCancelRef.current?.();
    quickMatchCancelRef.current = null;
    setStatus("idle");
  }

  /** Sends any message shaped for this game's reducer. */
  const send = useCallback((message) => {
    connRef.current?.send(message);
  }, []);

  function leave() {
    connRef.current?.close();
    connRef.current = null;
    quickMatchCancelRef.current?.();
    quickMatchCancelRef.current = null;
    setCode(null);
    setRoomData(null);
    setStatus("idle");
    setError(null);
    setGuestCount(0);
    setGuestIndex(null);
    setPlayerNames([]);
  }

  // If the pseudo changes (or is set) while in a room, tell everyone.
  useEffect(() => {
    const c = connRef.current;
    if (!c || !profileName) return;
    if (c.setHostName) c.setHostName(profileName);
    else if (c.setGuestName) c.setGuestName(profileName);
  }, [profileName]);

  /**
   * Map each seat id (in room order: host first, then guests in join order) to its pseudo.
   * `seatIds` e.g. ["A","B","C"] → { A: "Julien", B: "Emma" }; seats without a pseudo are left out
   * so the game's own default label ("Joueur 2"…) still applies.
   */
  const seatNames = (seatIds) => {
    const out = {};
    seatIds.forEach((id, i) => {
      if (playerNames[i]) out[id] = playerNames[i];
    });
    return out;
  };

  const myIndex = guestIndex === null ? 0 : 1 + guestIndex;

  return { playerNames, myIndex, seatNames, status, code, roomData, error, guestCount, guestConnected: guestCount > 0, guestIndex, create, join, quickMatch, cancelQuickMatch, send, leave };
}
