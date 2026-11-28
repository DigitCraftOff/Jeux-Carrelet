import React, { useState } from "react";
import { getInvite } from "../multiplayer/invite.js";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useProfileName } from "../hooks/useProfileName.js";
import NicknamePrompt from "./NicknamePrompt.jsx";
import { useOnlineRoom } from "../multiplayer/useOnlineRoom.js";
import { RoomCodeCard, ConnectingPulse, PeerStatusChip, ButtonSpinner } from "../multiplayer/OnlineUI.jsx";
import { INK, PAPER, PAPER_LINE, FELT, RED, fontDisplay, fontBody } from "../theme.js";

export const SEATS = ["A", "B", "C", "D", "E", "F"];

export function JoinForm({ onJoin, onBack, busy, errorMsg }) {
  const [code, setCode] = useState(() => getInvite()?.code || "");
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <p style={{ ...fontDisplay, fontSize: 22, textAlign: "center" }}>Rejoindre un salon</p>
      <input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
        placeholder="Code à 4 caractères"
        style={{ fontFamily: "'Space Mono', monospace", borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent", fontSize: 22, letterSpacing: 4, textTransform: "uppercase" }}
        className="w-full py-1.5 outline-none text-center"
      />
      <button onClick={() => onJoin(code)} disabled={busy || code.length !== 4} style={{ background: RED, color: PAPER, ...fontBody, opacity: busy || code.length !== 4 ? 0.6 : 1 }} className="w-full rounded-xl py-3 font-semibold flex items-center justify-center gap-2">
        {busy && <ButtonSpinner />} {busy ? "Connexion…" : "Rejoindre"}
      </button>
      <button onClick={onBack} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
        Retour
      </button>
      {errorMsg && <span style={{ color: RED, ...fontBody }} className="text-xs text-center">{errorMsg}</span>}
    </div>
  );
}

/**
 * Private-room flow shared by the newer games: create a room (4-letter code) or join one,
 * wait for guests, then the host starts. The game itself supplies reducer/init/View.
 *
 * reducer(state,msg) handles game messages (must understand {type:"setName", seat, name});
 * init(seats, names, config) builds the starting state; View renders it.
 */
export default function GenericOnline({ id, icon, title = "Jouer en salon privé", maxGuests, minGuests = 1, reducer, init, View, Configure, defaultConfig = {}, onLeave }) {
  const room = useOnlineRoom({
    initialState: null,
    reducer: (state, msg) => {
      if (msg.type === "__init__") return msg.game;
      if (!state) return state;
      return reducer(state, msg);
    },
    maxGuests,
  });
  const [screen, setScreen] = useState(() => (getInvite() ? "join" : "choose")); // choose | configure | join | waiting-host | waiting-guest | playing
  const [amHost, setAmHost] = usePersistentState(`${id}-online:amHost`, null);
  const [myName, setMyName] = useProfileName();
  const [config, setConfig] = useState(defaultConfig);
  const mySeat = amHost ? "A" : SEATS[1 + (room.guestIndex ?? 0)];

  React.useEffect(() => {
    if (room.roomData && myName && room.roomData.names?.[mySeat] === undefined) {
      room.send({ type: "setName", seat: mySeat, name: myName });
    }
  }, [room.roomData, myName, mySeat]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (screen === "waiting-guest" && room.roomData) setScreen("playing");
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
  function startGame() {
    const total = 1 + room.guestCount;
    room.send({ type: "__init__", game: init(SEATS.slice(0, total), { A: myName }, config) });
    setScreen("playing");
  }
  function cancelToChoose() {
    room.leave();
    setAmHost(null);
    setScreen("choose");
  }

  if (!myName) return <NicknamePrompt onReady={setMyName} subtitle="Ton pseudo sera visible des autres joueurs." />;

  const card = (children) => (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">{children}</div>
  );

  if (screen === "choose") {
    return card(
      <>
        <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">{icon}</div>
        <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>{title}</p>
        <button onClick={() => (Configure ? setScreen("configure") : handleCreate())} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
          Créer un salon
        </button>
        <button onClick={() => setScreen("join")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
          Rejoindre avec un code
        </button>
      </>
    );
  }
  if (screen === "configure") {
    return card(
      <>
        <Configure config={config} setConfig={setConfig} />
        <button onClick={handleCreate} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">Créer le salon</button>
        <button onClick={() => setScreen("choose")} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">Retour</button>
      </>
    );
  }
  if (screen === "join") return <JoinForm onJoin={handleJoin} onBack={() => setScreen("choose")} busy={room.status === "joining"} errorMsg={room.error} />;
  if (screen === "waiting-host") {
    return card(
      <>
        <RoomCodeCard code={room.code} />
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-sm text-center">{room.guestCount} joueur(s) rejoint(s) (max {maxGuests})</span>
        <button onClick={startGame} disabled={room.guestCount < minGuests} style={{ background: RED, color: PAPER, ...fontBody, opacity: room.guestCount < minGuests ? 0.5 : 1 }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
          {room.guestCount < minGuests ? `En attente d'au moins ${minGuests} joueur${minGuests > 1 ? "s" : ""}…` : `Commencer avec ${room.guestCount + 1} joueurs`}
        </button>
        <button onClick={cancelToChoose} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">Retour</button>
      </>
    );
  }
  if (screen === "waiting-guest") {
    return card(
      <>
        <ConnectingPulse label="Connecté ! En attente que l'hôte lance la partie…" />
        <button onClick={cancelToChoose} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">Retour</button>
      </>
    );
  }
  if (!room.roomData) return card(<span style={fontBody} className="text-sm">Chargement de la partie…</span>);

  const guestsExpected = room.roomData.seats.length - 1;
  const waitingMessage = amHost && room.guestCount < guestsExpected ? `${room.guestCount}/${guestsExpected} autres joueurs connectés` : null;
  return (
    <div className="w-full flex flex-col items-center gap-3">
      <PeerStatusChip connected code={room.code} players={room.playerNames} myIndex={room.myIndex} />
      <View state={room.roomData} dispatch={room.send} mySeat={mySeat} waitingMessage={waitingMessage} />
      <button
        onClick={() => {
          room.leave();
          setAmHost(null);
          onLeave();
        }}
        style={{ background: "transparent", color: PAPER_LINE, ...fontBody }}
        className="text-xs underline"
      >
        Quitter le salon
      </button>
    </div>
  );
}
