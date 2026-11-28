import React, { useState } from "react";
import { getInvite } from "../multiplayer/invite.js";
import { setLiveNames, liveName } from "../multiplayer/liveNames.js";
import { Wifi, Trophy } from "lucide-react";
import Confetti from "../components/Confetti.jsx";
import { useOnlineRoom } from "../multiplayer/useOnlineRoom.js";
import { RoomCodeCard, ConnectingPulse, PeerStatusChip, ButtonSpinner } from "../multiplayer/OnlineUI.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono } from "../theme.js";
import { initBeloteState, beloteReducer, bestSuitFor, aiChooseCard, legalCardsToPlay } from "./beloteEngine.js";

const SUITS = ["♠", "♥", "♦", "♣"];

function Card({ c, onClick, disabled, small }) {
  const isRed = c.suit === "♥" || c.suit === "♦";
  const w = small ? 34 : 46;
  const h = w * 1.4;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        width: w,
        height: h,
        background: "linear-gradient(160deg, #faf5ea 0%, #f0e9d8 100%)",
        border: "2px solid #e4dcc4",
        borderRadius: 6,
        boxShadow: "0 1px 0 rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.15)",
        color: isRed ? RED : INK,
        fontFamily: "'Space Mono', monospace",
        fontWeight: 700,
        fontSize: small ? 12 : 14,
        opacity: disabled ? 0.35 : 1,
      }}
      className="shrink-0 flex flex-col items-center justify-center active:scale-95 transition"
    >
      <span>{c.rank}</span>
      <span>{c.suit}</span>
    </button>
  );
}

function seatLabel(seat, mySeat, humanSeatCount) {
  if (seat === mySeat) return "Toi";
  if (seat < humanSeatCount) return liveName(seat, `Joueur ${seat + 1}`);
  return `IA ${seat + 1}`;
}

function TableView({ state, dispatch, mySeat, isHost }) {
  const gameOver = state.teamScores.A >= 501 || state.teamScores.B >= 501;
  const myTeam = mySeat % 2 === 0 ? "A" : "B";
  const myWon = gameOver && state.teamScores[myTeam] > state.teamScores[myTeam === "A" ? "B" : "A"];
  const humanSeatCount = state.humanSeatCount;
  const aiSeats = [0, 1, 2, 3].filter((s) => s >= humanSeatCount);

  // Host drives AI-controlled seats so only one device ever dispatches for them.
  React.useEffect(() => {
    if (!isHost) return;
    if (state.phase === "bidding" && aiSeats.includes(state.biddingSeat)) {
      const t = setTimeout(() => {
        const { suit, score } = bestSuitFor(state.hands[state.biddingSeat]);
        dispatch({ type: "bid", seat: state.biddingSeat, choice: score >= 18 || state.passCount + 1 >= 4 ? suit : "pass" });
      }, 600);
      return () => clearTimeout(t);
    }
    if (state.phase === "playing" && aiSeats.includes(state.turnSeat) && state.trick.length < 4) {
      const t = setTimeout(() => {
        const card = aiChooseCard(state.hands[state.turnSeat], state.trick, state.trumpSuit, state.turnSeat);
        dispatch({ type: "play", seat: state.turnSeat, cardId: card.id });
      }, 700);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHost, state.phase, state.biddingSeat, state.turnSeat, state.trick.length]);

  const myTurn = state.phase === "playing" && state.turnSeat === mySeat;
  const legalForMe = myTurn ? legalCardsToPlay(state.hands[mySeat], state.trick, state.trumpSuit, mySeat) : [];
  const myBidTurn = state.phase === "bidding" && state.biddingSeat === mySeat;

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-2xl rounded-2xl card-shadow p-4 flex flex-col gap-3">
      <div className="flex items-center justify-center gap-4">
        <span style={fontMono} className="text-xs">
          {myTeam === "A" ? "Ton équipe" : "Adversaires"}: {state.teamScores.A}
        </span>
        <span style={fontMono} className="text-xs">
          {myTeam === "B" ? "Ton équipe" : "Adversaires"}: {state.teamScores.B}
        </span>
      </div>

      {gameOver && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="rounded-xl p-3 flex items-center gap-2 justify-center">
          {myWon && <Confetti count={24} />}
          <Trophy size={16} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">
            {myWon ? "Ton équipe gagne !" : "L'équipe adverse gagne"}
          </span>
        </div>
      )}

      {!gameOver && state.phase === "bidding" && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2">
          <span style={fontBody} className="text-sm text-center">
            {myBidTurn ? "À toi : choisis l'atout ou passe" : `${seatLabel(state.biddingSeat, mySeat, humanSeatCount)} réfléchit…`}
          </span>
          {myBidTurn && (
            <div className="flex flex-wrap gap-2 justify-center">
              {SUITS.map((s) => (
                <button key={s} onClick={() => dispatch({ type: "bid", seat: mySeat, choice: s })} style={{ background: FELT, color: PAPER, fontFamily: "'Space Mono', monospace" }} className="rounded-lg w-12 h-12 text-xl font-bold">
                  {s}
                </button>
              ))}
              <button onClick={() => dispatch({ type: "bid", seat: mySeat, choice: "pass" })} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="rounded-lg px-4 py-2 text-sm font-semibold">
                Passer
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5 justify-center">
            {state.hands[mySeat].map((c) => (
              <Card key={c.id} c={c} small disabled />
            ))}
          </div>
        </div>
      )}

      {!gameOver && state.phase === "roundEnd" && state.roundResult && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2 text-center">
          <span style={fontBody} className="text-sm font-semibold">
            Atout {state.trumpSuit} — {state.roundResult.capot ? "Capot !" : state.roundResult.success ? "Contrat réussi" : "Contrat chuté"} : {state.roundResult.pointsA} - {state.roundResult.pointsB}
            {state.roundResult.beloteTeam && ` (+20 Belote-Rebelote)`}
          </span>
          <button onClick={() => dispatch({ type: "nextRound" })} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-4 py-2 text-sm font-semibold">
            Donne suivante
          </button>
        </div>
      )}

      {!gameOver && state.phase === "playing" && (
        <>
          <div style={{ background: myTurn ? GREEN_OK : PAPER_ALT, color: myTurn ? PAPER : "#8d7a52" }} className="rounded-lg py-1.5 text-center">
            <span style={fontBody} className="text-xs font-semibold">
              Atout <strong style={fontMono}>{state.trumpSuit}</strong> ({seatLabel(state.preneur, mySeat, humanSeatCount)}) · {myTurn ? "À toi de jouer" : `${seatLabel(state.turnSeat, mySeat, humanSeatCount)} joue…`}
            </span>
          </div>

          <div style={{ minHeight: 90, background: FELT }} className="flex items-center justify-center gap-2 rounded-xl px-2">
            {state.trick.length === 0 && (
              <span style={{ ...fontBody, color: "rgba(250,245,230,0.6)" }} className="text-xs">Le pli commence…</span>
            )}
            {state.trick.map((t, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <span style={{ ...fontBody, fontSize: 9, color: "rgba(250,245,230,0.7)" }}>{seatLabel(t.seat, mySeat, humanSeatCount)}</span>
                <Card c={t.card} small disabled />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 justify-center">
            {state.hands[mySeat].map((c) => (
              <Card key={c.id} c={c} onClick={() => dispatch({ type: "play", seat: mySeat, cardId: c.id })} disabled={!myTurn || !legalForMe.some((l) => l.id === c.id)} />
            ))}
          </div>

          <div className="flex justify-center gap-4" style={fontMono}>
            {[0, 1, 2, 3]
              .filter((s) => s !== mySeat)
              .map((s) => (
                <span key={s} style={{ fontSize: 10, color: "#8d7a52" }}>
                  {seatLabel(s, mySeat, humanSeatCount)}: {state.hands[s].length}
                </span>
              ))}
          </div>
        </>
      )}
    </div>
  );
}

function OnlineConfigure({ onCreate, onGoJoin, onBack }) {
  const [playerCount, setPlayerCount] = useState(4);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <Wifi size={26} color={FELT} />
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Créer un salon</p>
      <div className="flex flex-col items-center gap-2 w-full">
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">
          Combien de joueurs humains ? (l'IA remplit les sièges restants, toujours 4 au total)
        </span>
        <div className="flex gap-2">
          {[2, 3, 4].map((n) => (
            <button key={n} onClick={() => setPlayerCount(n)} style={{ background: playerCount === n ? FELT : PAPER_LINE, color: playerCount === n ? PAPER : INK, fontFamily: "'Space Mono', monospace" }} className="w-11 h-11 rounded-lg font-bold">
              {n}
            </button>
          ))}
        </div>
        {playerCount === 2 && (
          <span style={{ ...fontBody, color: "#8d7a52" }} className="text-xs text-center max-w-xs">
            Vous deux jouerez ensemble en équipe (sièges 0 et 2), contre 2 IA.
          </span>
        )}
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
      <button onClick={() => onJoin(code)} disabled={busy || code.length !== 4} style={{ background: RED, color: PAPER, ...fontBody, opacity: busy || code.length !== 4 ? 0.6 : 1 }} className="w-full rounded-xl py-3 font-semibold flex items-center justify-center gap-2">
        {busy && <ButtonSpinner />} {busy ? "Connexion…" : "Rejoindre"}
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

export default function OnlineBelote({ onLeave }) {
  const room = useOnlineRoom({
    initialState: null,
    reducer: (state, msg) => {
      if (msg.type === "__init__") return msg.game;
      if (!state) return state;
      return beloteReducer(state, msg);
    },
    maxGuests: 3,
  });
  setLiveNames(room.seatNames([0, 1, 2, 3]));
  const [screen, setScreen] = useState(() => (getInvite() ? "join" : "choose"));
  const [amHost, setAmHost] = usePersistentState("belote-online:amHost", null);
  const [pendingCount, setPendingCount] = useState(4);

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
    room.send({ type: "__init__", game: initBeloteState(pendingCount) });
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
        <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">
          2 à 4 joueurs humains ; l'IA complète les sièges manquants (toujours 4 au total).
        </p>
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
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-5">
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
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-5">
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

  const mySeat = amHost ? 0 : 1 + (room.guestIndex ?? 0);

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <PeerStatusChip connected code={room.code} players={room.playerNames} myIndex={room.myIndex} />
      <TableView state={room.roomData} dispatch={room.send} mySeat={mySeat} isHost={amHost} />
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
