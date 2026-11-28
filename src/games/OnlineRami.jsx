import React, { useState } from "react";
import { getInvite } from "../multiplayer/invite.js";
import { setLiveNames, liveName } from "../multiplayer/liveNames.js";
import { Wifi, Trophy, Layers as StockIcon } from "lucide-react";
import Confetti from "../components/Confetti.jsx";
import { useOnlineRoom } from "../multiplayer/useOnlineRoom.js";
import { RoomCodeCard, ConnectingPulse, PeerStatusChip, ButtonSpinner } from "../multiplayer/OnlineUI.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono } from "../theme.js";
import { initRamiState, ramiReducer, isValidMeld, isSet, isRun } from "./ramiEngine.js";

const RANK_LABEL = { 1: "A", 11: "J", 12: "Q", 13: "K" };
const SEAT_NAMES = { A: "Toi", B: "Joueur 2", C: "Joueur 3", D: "Joueur 4" };
function seatLabel(seat, mySeat) {
  return seat === mySeat ? "Toi" : liveName(seat, SEAT_NAMES[seat] || seat);
}

function Card({ c, size = "normal", selected, onClick }) {
  const isRed = c.suit === "♥" || c.suit === "♦";
  const w = size === "small" ? 40 : 52;
  const h = w * 1.4;
  return (
    <button
      onClick={onClick}
      style={{
        width: w,
        height: h,
        background: "linear-gradient(160deg, #faf5ea 0%, #f0e9d8 100%)",
        border: `2px solid ${selected ? GOLD : "#e4dcc4"}`,
        borderRadius: 7,
        boxShadow: selected ? `0 0 0 2px ${GOLD}, 0 3px 6px rgba(0,0,0,0.2)` : "0 1px 0 rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.15)",
        color: isRed ? RED : INK,
        fontFamily: "'Space Mono', monospace",
        fontWeight: 700,
        fontSize: size === "small" ? 13 : 15,
        transform: selected ? "translateY(-8px)" : "none",
        transition: "transform 0.15s ease",
      }}
      className="shrink-0 flex flex-col items-center justify-center active:scale-95"
    >
      <span>{RANK_LABEL[c.rank] || c.rank}</span>
      <span>{c.suit}</span>
    </button>
  );
}

function MeldGroup({ cards }) {
  return (
    <div className="flex -space-x-2">
      {cards.map((c) => (
        <Card key={c.id} c={c} size="small" />
      ))}
    </div>
  );
}

export function TableView({ state, dispatch, mySeat }) {
  const [selected, setSelected] = useState([]);
  const myTurn = state.turn === mySeat;
  const myHand = state.hands[mySeat];
  const others = state.seats.filter((s) => s !== mySeat);
  const maxTotal = Math.max(...Object.values(state.totals));
  const matchOver = maxTotal >= 100;
  const champion = state.seats.find((s) => state.totals[s] === Math.min(...Object.values(state.totals)));

  function toggleSelect(id) {
    if (!myTurn || !state.drawn) return;
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }
  function doMeld() {
    const cards = myHand.filter((c) => selected.includes(c.id));
    if (!isValidMeld(cards)) return;
    dispatch({ type: "meld", seat: mySeat, cardIds: selected });
    setSelected([]);
  }
  function doDiscard() {
    if (selected.length !== 1) return;
    dispatch({ type: "discard", seat: mySeat, cardId: selected[0] });
    setSelected([]);
  }
  function canLayOffOnto(meld) {
    if (selected.length !== 1 || !myTurn || !state.drawn) return false;
    const card = myHand.find((c) => c.id === selected[0]);
    if (!card) return false;
    const extended = [...meld, card];
    return isSet(extended) || isRun(extended);
  }
  function doLayoff(meldOwnerSeat, meldIndex) {
    dispatch({ type: "layoff", seat: mySeat, cardId: selected[0], meldOwnerSeat, meldIndex });
    setSelected([]);
  }

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-2xl rounded-2xl card-shadow p-4 flex flex-col gap-3">
      <div className="flex items-center justify-center gap-4 flex-wrap">
        {state.seats.map((s) => (
          <span key={s} style={fontMono} className="text-xs">
            {seatLabel(s, mySeat)}: {state.totals[s]}
          </span>
        ))}
      </div>

      {matchOver && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="rounded-xl p-3 flex items-center gap-2 justify-center">
          {champion === mySeat && <Confetti count={24} />}
          <Trophy size={16} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">
            {champion === mySeat ? "Tu remportes la partie !" : `${seatLabel(champion, mySeat)} remporte la partie`}
          </span>
        </div>
      )}

      {!matchOver && state.roundOver && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2 text-center">
          <span style={fontBody} className="text-sm font-semibold">
            {state.roundOver.winner === mySeat ? "Tu as vidé ta main !" : `${seatLabel(state.roundOver.winner, mySeat)} a vidé sa main.`} +{state.roundOver.deadwood} points aux autres.
          </span>
          <button onClick={() => dispatch({ type: "nextRound" })} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-4 py-2 text-sm font-semibold">
            Manche suivante
          </button>
        </div>
      )}

      {!matchOver && !state.roundOver && (
        <>
          {others.map((s) => (
            <div key={s} className="flex flex-col gap-1">
              <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">
                Combinaisons de {seatLabel(s, mySeat)} ({state.hands[s].length} en main)
              </span>
              <div style={{ minHeight: 36 }} className="flex flex-wrap gap-2 justify-center">
                {state.melds[s].map((m, i) => (
                  <button key={i} onClick={() => canLayOffOnto(m) && doLayoff(s, i)} disabled={!canLayOffOnto(m)} style={{ borderRadius: 8, boxShadow: canLayOffOnto(m) ? `0 0 0 2px ${GOLD}` : "none" }} className="active:scale-95 transition">
                    <MeldGroup cards={m} />
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div style={{ background: myTurn ? GREEN_OK : PAPER_ALT, color: myTurn ? PAPER : "#8d7a52" }} className="rounded-lg py-1.5 text-center">
            <span style={fontBody} className="text-xs font-semibold">
              {myTurn ? (state.drawn ? "Pose une combinaison, tape une combinaison existante pour y ajouter une carte, ou défausse" : "À toi : pioche pour commencer") : `Tour de ${seatLabel(state.turn, mySeat)}…`}
            </span>
          </div>

          <div style={{ background: FELT }} className="rounded-xl p-3 flex items-center justify-center gap-3">
            <button
              onClick={() => myTurn && !state.drawn && dispatch({ type: "draw", seat: mySeat, source: "stock" })}
              disabled={!myTurn || state.drawn}
              style={{ background: "rgba(255,255,255,0.12)", color: PAPER, opacity: !myTurn || state.drawn ? 0.4 : 1 }}
              className="rounded-lg w-12 h-16 flex flex-col items-center justify-center gap-1 active:scale-95 transition"
            >
              <StockIcon size={14} />
              <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 10 }}>{state.deck.length}</span>
            </button>
            <button
              onClick={() => myTurn && !state.drawn && dispatch({ type: "draw", seat: mySeat, source: "discard" })}
              disabled={!myTurn || state.drawn || state.discard.length === 0}
              style={{ opacity: !myTurn || state.drawn ? 0.4 : 1 }}
              className="active:scale-95 transition"
            >
              {state.discard.length > 0 ? <Card c={state.discard[state.discard.length - 1]} /> : <div style={{ width: 52, height: 72, border: "2px dashed rgba(255,255,255,0.3)", borderRadius: 7 }} />}
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">
              Tes combinaisons posées
            </span>
            <div style={{ minHeight: 36 }} className="flex flex-wrap gap-2 justify-center">
              {state.melds[mySeat].map((m, i) => (
                <button key={i} onClick={() => canLayOffOnto(m) && doLayoff(mySeat, i)} disabled={!canLayOffOnto(m)} style={{ borderRadius: 8, boxShadow: canLayOffOnto(m) ? `0 0 0 2px ${GOLD}` : "none" }} className="active:scale-95 transition">
                  <MeldGroup cards={m} />
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="flex gap-1.5 justify-center flex-wrap">
              {myHand.map((c) => (
                <Card key={c.id} c={c} selected={selected.includes(c.id)} onClick={() => toggleSelect(c.id)} />
              ))}
            </div>
          </div>

          {myTurn && state.drawn && (
            <div className="flex items-center justify-center gap-2">
              <button onClick={doMeld} disabled={selected.length < 3} style={{ background: GREEN_OK, color: PAPER, opacity: selected.length < 3 ? 0.4 : 1, ...fontBody }} className="rounded-xl px-4 py-2 text-sm font-semibold">
                Poser ({selected.length})
              </button>
              <button onClick={doDiscard} disabled={selected.length !== 1} style={{ background: RED, color: PAPER, opacity: selected.length !== 1 ? 0.4 : 1, ...fontBody }} className="rounded-xl px-4 py-2 text-sm font-semibold">
                Défausser
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function OnlineConfigure({ onCreate, onGoJoin, onBack }) {
  const [playerCount, setPlayerCount] = useState(2);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <Wifi size={26} color={FELT} />
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Créer un salon</p>
      <div className="flex flex-col items-center gap-2 w-full">
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">
          Combien de joueurs au total ?
        </span>
        <div className="flex gap-2">
          {[2, 3, 4].map((n) => (
            <button key={n} onClick={() => setPlayerCount(n)} style={{ background: playerCount === n ? FELT : PAPER_LINE, color: playerCount === n ? PAPER : INK, fontFamily: "'Space Mono', monospace" }} className="w-11 h-11 rounded-lg font-bold">
              {n}
            </button>
          ))}
        </div>
      </div>
      <button onClick={() => onCreate(playerCount)} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        Créer le salon
      </button>
      <button onClick={onGoJoin} style={{ background: "transparent", color: "#6b6250", ...fontBody }} className="text-xs underline">
        J'ai déjà un code, rejoindre
      </button>
      <button onClick={onBack} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
        Retour
      </button>
    </div>
  );
}

function OnlineJoinForm({ onJoin, onBack, busy, errorMsg }) {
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
      <button onClick={() => onJoin(code)} disabled={busy || code.length !== 4} style={{ background: RED, color: PAPER, ...fontBody, opacity: busy || code.length !== 4 ? 0.6 : 1 }} className="w-full rounded-xl py-3 font-semibold">
        {busy ? "Connexion…" : "Rejoindre"}
      </button>
      <button onClick={onBack} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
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

const ALL_SEATS = ["A", "B", "C", "D"];

export default function OnlineRami({ onLeave }) {
  const room = useOnlineRoom({
    initialState: null,
    reducer: (state, msg) => {
      if (msg.type === "__init__") return msg.game;
      if (!state) return state;
      return ramiReducer(state, msg);
    },
    maxGuests: 3,
  });
  setLiveNames(room.seatNames(ALL_SEATS));
  const [screen, setScreen] = useState(() => (getInvite() ? "join" : "choose"));
  const [amHost, setAmHost] = usePersistentState("rami-online:amHost", null);
  const [pendingCount, setPendingCount] = useState(2);

  React.useEffect(() => {
    if (screen === "waiting-guest" && room.roomData) setScreen("playing");
  }, [screen, room.roomData]);

  async function handleCreate(playerCount) {
    const code = await room.create();
    if (code) {
      setAmHost(true);
      setPendingCount(playerCount);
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
    const seats = ALL_SEATS.slice(0, pendingCount);
    room.send({ type: "__init__", game: initRamiState(seats) });
    setScreen("playing");
  }
  function cancelToChoose() {
    room.leave();
    setAmHost(null);
    setScreen("choose");
  }

  if (screen === "choose") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
        <Wifi size={26} color={FELT} />
        <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Jouer en ligne</p>
        <button onClick={() => setScreen("configure")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
          Créer un salon
        </button>
        <button onClick={() => setScreen("join")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
          Rejoindre avec un code
        </button>
      </div>
    );
  }
  if (screen === "configure") return <OnlineConfigure onCreate={handleCreate} onGoJoin={() => setScreen("join")} onBack={() => setScreen("choose")} />;
  if (screen === "join") return <OnlineJoinForm onJoin={handleJoin} onBack={() => setScreen("choose")} busy={room.status === "joining"} errorMsg={room.error} />;

  if (screen === "waiting-host") {
    const stillNeeded = pendingCount - 1 - room.guestCount;
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-4">
        <RoomCodeCard code={room.code} />
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-sm text-center">
          {room.guestCount}/{pendingCount - 1} autres joueurs connectés
        </span>
        <button onClick={startGame} disabled={stillNeeded > 0} style={{ background: RED, color: PAPER, ...fontBody, opacity: stillNeeded > 0 ? 0.5 : 1 }} className="w-full rounded-xl py-3 font-semibold">
          {stillNeeded > 0 ? `En attente de ${stillNeeded} joueur(s) de plus…` : "Commencer la partie"}
        </button>
        <button onClick={cancelToChoose} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
          Retour
        </button>
      </div>
    );
  }

  if (screen === "waiting-guest") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-4">
        <ConnectingPulse label="Connecté ! En attente que l'hôte lance la partie…" />
        <button onClick={cancelToChoose} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
          Retour
        </button>
      </div>
    );
  }

  if (!room.roomData) {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 text-center">
        <span style={fontBody} className="text-sm">
          Chargement de la partie…
        </span>
      </div>
    );
  }

  const mySeat = amHost ? "A" : ALL_SEATS[1 + (room.guestIndex ?? 0)];

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <PeerStatusChip connected code={room.code} players={room.playerNames} myIndex={room.myIndex} />
      <TableView state={room.roomData} dispatch={room.send} mySeat={mySeat} />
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
