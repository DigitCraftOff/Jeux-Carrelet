import React, { useState } from "react";
import { getInvite } from "./invite.js";
import { Wifi, ArrowRight, Shuffle } from "lucide-react";
import { useOnlineRoom } from "./useOnlineRoom.js";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { RoomCodeCard, ConnectingPulse, PeerStatusChip, ButtonSpinner } from "./OnlineUI.jsx";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, fontDisplay, fontBody, fontMono } from "../theme.js";

/**
 * A generic online lobby+table shell for exactly-2-player games.
 * - `storageKeyPrefix`: unique per game, used for persisting whether this
 *   device is host or guest across reloads (e.g. "morpion-online").
 * - `initialState(seats)`: builds a fresh game state for seats=['A','B'].
 * - `reducer(state, msg)`: pure function, same one usable for local play.
 * - `renderGame({ state, dispatch, mySeat, opponentConnected })`: the actual board UI.
 */
export default function TwoPlayerOnlineShell({ storageKeyPrefix, gameId, initialState, reducer, renderGame, subtitle }) {
  const room = useOnlineRoom({
    initialState: null,
    reducer: (state, msg) => {
      if (msg.type === "__init__") return msg.game;
      if (!state) return state;
      return reducer(state, msg);
    },
    maxGuests: 1,
  });
  const [screen, setScreen] = useState("choose"); // choose | waiting-host | waiting-guest | searching | playing
  const [amHost, setAmHost] = usePersistentState(`${storageKeyPrefix}:amHost`, null);

  React.useEffect(() => {
    if (screen === "waiting-host" && amHost && room.guestCount >= 1 && !room.roomData) {
      room.send({ type: "__init__", game: initialState(["A", "B"]) });
    }
  }, [screen, amHost, room.guestCount, room.roomData]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if ((screen === "waiting-host" || screen === "waiting-guest" || screen === "searching") && room.roomData) setScreen("playing");
  }, [screen, room.roomData]);

  async function handleCreate() {
    const code = await room.create();
    if (code) {
      setAmHost(true);
      setScreen("waiting-host");
    }
  }
  async function handleJoin(code) {
    const ok = await room.join(code);
    if (ok) {
      setAmHost(false);
      setScreen("waiting-guest");
    }
  }
  async function handleQuickMatch() {
    setScreen("searching");
    const iAmHost = await room.quickMatch(gameId);
    if (iAmHost === null) {
      setScreen("choose");
      return;
    }
    setAmHost(iAmHost);
    if (iAmHost) {
      room.send({ type: "__init__", game: initialState(["A", "B"]) });
    }
    // room.roomData arriving flips the screen to "playing" via the effect above.
  }
  function cancelSearch() {
    room.cancelQuickMatch();
    setScreen("choose");
  }
  function leave() {
    room.leave();
    setAmHost(null);
    setScreen("choose");
  }

  if (screen === "choose") {
    return <ChooseScreen onCreate={handleCreate} onJoin={handleJoin} onQuickMatch={gameId ? handleQuickMatch : null} busy={room.status === "creating" || room.status === "joining"} errorMsg={room.error} subtitle={subtitle} />;
  }

  if (screen === "searching") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-5">
        <ConnectingPulse label="Recherche d'un adversaire…" />
        <p style={{ ...fontBody, color: "#8d7a52" }} className="text-xs text-center max-w-xs">
          Dès qu'un autre joueur cherche une partie rapide en même temps que toi, vous serez mis en relation automatiquement.
        </p>
        <button onClick={cancelSearch} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
          Annuler la recherche
        </button>
      </div>
    );
  }

  if (screen === "waiting-host") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-5">
        <RoomCodeCard code={room.code} />
        <ConnectingPulse label="En attente de l'autre joueur…" />
        <p style={{ ...fontBody, color: "#8d7a52" }} className="text-xs text-center max-w-xs">
          Donne ce code à voix haute ou par message. La partie démarre automatiquement dès qu'il rejoint.
        </p>
        <button onClick={leave} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
          Retour
        </button>
      </div>
    );
  }

  if (screen === "waiting-guest") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-5">
        <ConnectingPulse label="Connecté ! La partie démarre dans un instant…" />
        <button onClick={leave} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
          Retour
        </button>
      </div>
    );
  }

  if (!room.roomData) {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex items-center justify-center gap-2 text-center">
        <ButtonSpinner />
        <span style={fontBody} className="text-sm">
          Chargement…
        </span>
      </div>
    );
  }

  const mySeat = amHost ? "A" : "B";
  return (
    <div className="w-full flex flex-col items-center gap-3">
      <PeerStatusChip connected={room.guestConnected} code={room.code} players={room.playerNames} myIndex={room.myIndex} />
      {renderGame({ state: room.roomData, dispatch: room.send, mySeat, opponentConnected: room.guestConnected })}
      <button onClick={leave} style={{ background: "transparent", color: PAPER_LINE, ...fontBody }} className="text-xs underline">
        Quitter le salon
      </button>
    </div>
  );
}

function ChooseScreen({ onCreate, onJoin, onQuickMatch, busy, errorMsg, subtitle }) {
  const [mode, setMode] = useState(() => (getInvite() ? "join" : null));
  const [code, setCode] = useState(() => getInvite()?.code || "");

  if (mode === "join") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-4 items-center">
        <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
          <ArrowRight size={22} color={PAPER} />
        </div>
        <p style={{ ...fontDisplay, fontSize: 22, textAlign: "center" }}>Rejoindre un salon</p>
        <div style={{ background: PAPER_ALT, borderRadius: 14, padding: "18px 12px", width: "100%" }} className="flex justify-center">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
            placeholder="• • • •"
            autoFocus
            style={{ fontFamily: "'Space Mono', monospace", background: "transparent", fontSize: 30, letterSpacing: 10, textTransform: "uppercase", color: INK, width: "100%" }}
            className="outline-none text-center"
          />
        </div>
        <button
          onClick={() => onJoin(code)}
          disabled={busy || code.length !== 4}
          style={{ background: RED, color: PAPER, ...fontBody, opacity: busy || code.length !== 4 ? 0.5 : 1 }}
          className="w-full rounded-xl py-3 font-semibold flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          {busy && <ButtonSpinner />} {busy ? "Connexion…" : "Rejoindre"}
        </button>
        <button onClick={() => setMode(null)} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
          Retour
        </button>
        {errorMsg && (
          <span style={{ color: RED, ...fontBody }} className="text-xs text-center">
            {errorMsg}
          </span>
        )}
      </div>
    );
  }

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <Wifi size={22} color={PAPER} />
      </div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Jouer en ligne</p>
      {subtitle && (
        <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">
          {subtitle}
        </p>
      )}
      {onQuickMatch && (
        <button
          onClick={onQuickMatch}
          disabled={busy}
          style={{ background: RED, color: PAPER, ...fontBody, opacity: busy ? 0.6 : 1 }}
          className="w-full rounded-xl py-3 font-semibold flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          <Shuffle size={16} /> Partie rapide contre un inconnu
        </button>
      )}
      <button
        onClick={onCreate}
        disabled={busy}
        style={{ background: FELT, color: PAPER, ...fontBody, opacity: busy ? 0.6 : 1 }}
        className="w-full rounded-xl py-3 font-semibold flex items-center justify-center gap-2 active:scale-95 transition-transform"
      >
        {busy && <ButtonSpinner />} Créer un salon (entre amis)
      </button>
      <button onClick={() => setMode("join")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition-transform">
        Rejoindre avec un code
      </button>
      {errorMsg && (
        <span style={{ color: RED, ...fontBody }} className="text-xs text-center">
          {errorMsg}
        </span>
      )}
    </div>
  );
}
