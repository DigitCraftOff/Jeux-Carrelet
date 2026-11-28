import React, { useState } from "react";
import { getInvite } from "../multiplayer/invite.js";
import { setLiveNames, liveName } from "../multiplayer/liveNames.js";
import { Trophy, Crown, Layers, Layers as StockIcon } from "lucide-react";
import Confetti from "../components/Confetti.jsx";
import { useOnlineRoom } from "../multiplayer/useOnlineRoom.js";
import { RoomCodeCard, ConnectingPulse, PeerStatusChip, ButtonSpinner } from "../multiplayer/OnlineUI.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono } from "../theme.js";
import { initSkyjoState, skyjoReducer, cardColor } from "./skyjoEngine.js";

const ALL_SEATS = ["A", "B", "C", "D"];
const SEAT_NAMES = { A: "Toi", B: "Joueur 2", C: "Joueur 3", D: "Joueur 4" };

function seatLabel(seat, mySeat) {
  return seat === mySeat ? "Toi" : liveName(seat, SEAT_NAMES[seat] || seat);
}

function SkyjoCard({ value, faceUp, interactive, onClick, small }) {
  const colors = faceUp ? cardColor(value) : null;
  const size = small ? 34 : 44;
  return (
    <button
      onClick={onClick}
      disabled={!interactive}
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        background: faceUp ? `linear-gradient(160deg, ${colors.bg}dd 0%, ${colors.bg} 60%)` : "linear-gradient(160deg, #7a6a4a 0%, #5c4d33 100%)",
        border: `2px solid ${faceUp ? "#faf5e6" : "#8d7a52"}`,
        color: faceUp ? colors.fg : PAPER,
        fontFamily: "'Space Mono', monospace",
        fontWeight: 700,
        fontSize: small ? 13 : 15,
        boxShadow: interactive ? `0 0 0 2px ${GOLD}` : "0 1px 2px rgba(0,0,0,0.2)",
      }}
      className={`flex items-center justify-center transition-all ${interactive ? "active:scale-90" : ""}`}
    >
      {faceUp ? value : "?"}
    </button>
  );
}

export function TableView({ state, dispatch, mySeat, waitingMessage }) {
  const myTurn = state.phase === "turn" && state.seats[state.currentIdx] === mySeat;
  const myReveal = state.phase === "reveal" && state.seats[state.revealIdx] === mySeat;
  const minTotal = Math.min(...Object.values(state.totals));
  const winners = state.seats.filter((s) => state.totals[s] === minTotal);
  const winnerSeat = winners[0];
  const isTie = winners.length > 1;
  const others = state.seats.filter((s) => s !== mySeat);

  function Grid({ seat, compact }) {
    const grid = state.grids[seat];
    const interactive = (myReveal && seat === mySeat) || (myTurn && seat === mySeat && (state.subphase === "has-card" || state.subphase === "must-flip"));
    const isTheirTurn = state.phase === "turn" && state.seats[state.currentIdx] === seat;
    return (
      <div
        style={{
          border: isTheirTurn ? `2px solid ${GREEN_OK}` : `2px solid ${PAPER_LINE}`,
          background: isTheirTurn ? "rgba(46,125,50,0.06)" : "transparent",
        }}
        className="rounded-xl p-2 flex flex-col items-center gap-1.5"
      >
        <span style={{ ...fontBody, fontSize: compact ? 10 : 12, fontWeight: 600 }}>{seatLabel(seat, mySeat)}</span>
        <div className="grid grid-cols-4 gap-1">
          {grid.map((c, ci) => (
            <SkyjoCard
              key={ci}
              value={c.value}
              faceUp={c.faceUp}
              small={compact}
              interactive={interactive && (state.subphase === "has-card" || !c.faceUp)}
              onClick={() => {
                if (state.phase === "reveal") dispatch({ type: "flipDuringReveal", seat: mySeat, cardIdx: ci });
                else if (state.subphase === "has-card") dispatch({ type: "placeDrawn", seat: mySeat, cardIdx: ci });
                else if (state.subphase === "must-flip") dispatch({ type: "flipOwnCard", seat: mySeat, cardIdx: ci });
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (state.phase === "gameOver") {
    const iWon = !isTie && winnerSeat === mySeat;
    const iTied = isTie && winners.includes(mySeat);
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-lg rounded-2xl card-shadow p-6 flex flex-col items-center gap-4 text-center relative overflow-hidden">
        {(iWon || iTied) && <Confetti count={28} />}
        <Trophy size={32} color={GOLD} />
        <p style={{ ...fontDisplay, fontSize: 26 }}>
          {isTie ? `Égalité entre ${winners.map((s) => seatLabel(s, mySeat)).join(" et ")} !` : iWon ? "Tu remportes la partie !" : `${seatLabel(winnerSeat, mySeat)} remporte la partie`}
        </p>
        <p style={{ ...fontBody, color: "#6b6250" }} className="text-sm">{state.totals[winnerSeat]} points</p>
      </div>
    );
  }

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-2xl rounded-2xl card-shadow p-4 flex flex-col gap-3">
      {waitingMessage && (
        <div style={{ background: PAPER_ALT }} className="rounded-lg p-2 text-center">
          <span style={fontBody} className="text-xs">{waitingMessage}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2 justify-center">
        {state.seats.map((s) => (
          <div key={s} style={{ background: state.totals[s] === minTotal ? FELT : PAPER_LINE, color: state.totals[s] === minTotal ? PAPER : INK }} className="rounded-full px-3 py-1 flex items-center gap-1">
            {state.totals[s] === minTotal && <Crown size={12} color={GOLD} />}
            <span style={fontBody} className="text-xs">{seatLabel(s, mySeat)}</span>
            <span style={fontMono} className="text-xs font-bold">{state.totals[s]}</span>
          </div>
        ))}
      </div>

      {state.phase === "roundEnd" && state.lastRoundScores && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2">
          <span style={{ ...fontBody, fontWeight: 600 }} className="text-sm">Manche terminée</span>
          <div className="flex flex-wrap gap-2 justify-center">
            {state.seats.map((s) => (
              <span key={s} style={fontMono} className="text-xs">{seatLabel(s, mySeat)}: +{state.lastRoundScores[s]}</span>
            ))}
          </div>
          <button onClick={() => dispatch({ type: "nextRound" })} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-4 py-2 text-sm font-semibold active:scale-95 transition">
            Manche suivante
          </button>
        </div>
      )}

      {state.phase === "reveal" && (
        <div style={{ background: myReveal ? GREEN_OK : PAPER_ALT, color: myReveal ? PAPER : "#8d7a52" }} className="rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">
            {myReveal ? "Toi" : seatLabel(state.seats[state.revealIdx], mySeat)} : retourne {2 - state.revealCount} carte(s) pour commencer
          </span>
        </div>
      )}

      {state.phase === "turn" && (
        <>
          <div style={{ background: myTurn ? GREEN_OK : PAPER_ALT, color: myTurn ? PAPER : "#8d7a52" }} className="rounded-lg py-1.5 text-center">
            <span style={fontBody} className="text-xs font-semibold">
              {myTurn ? "À toi de jouer" : `Tour de ${seatLabel(state.seats[state.currentIdx], mySeat)}`}
              {state.finalTriggerIdx !== null && " · dernier tour !"}
            </span>
          </div>

          <div style={{ background: FELT }} className="rounded-xl p-3 flex items-center justify-center gap-4">
            <button
              onClick={() => dispatch({ type: "drawFromDeck", seat: mySeat })}
              disabled={!myTurn || state.subphase !== "need-draw"}
              style={{ background: "rgba(255,255,255,0.12)", color: PAPER, opacity: !myTurn || state.subphase !== "need-draw" ? 0.4 : 1 }}
              className="rounded-lg w-14 h-20 flex flex-col items-center justify-center gap-1 active:scale-95 transition"
            >
              <StockIcon size={16} />
              <span style={fontMono} className="text-xs">{state.deck.length}</span>
            </button>

            <button
              onClick={() => dispatch({ type: "drawFromDiscard", seat: mySeat })}
              disabled={!myTurn || state.subphase !== "need-draw" || state.discard.length === 0}
              style={{
                background: state.discard.length ? `linear-gradient(160deg, ${cardColor(state.discard[state.discard.length - 1].value).bg}dd, ${cardColor(state.discard[state.discard.length - 1].value).bg})` : "rgba(255,255,255,0.12)",
                color: state.discard.length ? cardColor(state.discard[state.discard.length - 1].value).fg : PAPER,
                opacity: !myTurn || state.subphase !== "need-draw" ? 0.4 : 1,
                border: "2px solid #faf5e6",
              }}
              className="rounded-lg w-14 h-20 flex items-center justify-center font-bold active:scale-95 transition"
            >
              <span style={fontMono} className="text-lg">{state.discard.length ? state.discard[state.discard.length - 1].value : "—"}</span>
            </button>

            {myTurn && state.drawnCard && (
              <div style={{ background: `linear-gradient(160deg, ${cardColor(state.drawnCard.value).bg}dd, ${cardColor(state.drawnCard.value).bg})`, color: cardColor(state.drawnCard.value).fg, border: `2px solid ${GOLD}` }} className="rounded-lg w-14 h-20 flex items-center justify-center font-bold">
                <span style={fontMono} className="text-lg">{state.drawnCard.value}</span>
              </div>
            )}
          </div>

          {myTurn && state.subphase === "has-card" && (
            <div style={fontBody} className="text-xs text-center opacity-80">
              Touche une carte de ta grille pour l'échanger{state.drawnCard?.from === "deck" ? ", ou défausse-la" : ""}.
            </div>
          )}
          {myTurn && state.subphase === "has-card" && state.drawnCard?.from === "deck" && (
            <button onClick={() => dispatch({ type: "discardAndFlip", seat: mySeat })} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="self-center rounded-lg px-3 py-1.5 text-xs font-semibold active:scale-95 transition">
              Défausser et retourner une carte cachée
            </button>
          )}
          {myTurn && state.subphase === "must-flip" && (
            <div style={fontBody} className="text-xs text-center opacity-80">Touche une de tes cartes cachées pour la révéler.</div>
          )}
        </>
      )}

      {others.length > 0 && (
        <div className="w-full overflow-x-auto">
          <div className="flex gap-2 justify-center" style={{ minWidth: "min-content" }}>
            {others.map((s) => (
              <Grid key={s} seat={s} compact />
            ))}
          </div>
        </div>
      )}

      <Grid seat={mySeat} />
    </div>
  );
}

function OnlineConfigure({ onCreate, onGoJoin, onBack }) {
  const [playerCount, setPlayerCount] = useState(2);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <Layers size={22} color={PAPER} />
      </div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Créer un salon</p>
      <div className="flex flex-col items-center gap-2 w-full">
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">Combien de joueurs au total ?</span>
        <div className="flex gap-2">
          {[2, 3, 4].map((n) => (
            <button key={n} onClick={() => setPlayerCount(n)} style={{ background: playerCount === n ? FELT : PAPER_LINE, color: playerCount === n ? PAPER : INK, fontFamily: "'Space Mono', monospace" }} className="w-11 h-11 rounded-lg font-bold">
              {n}
            </button>
          ))}
        </div>
      </div>
      <button onClick={() => onCreate(playerCount)} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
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

export default function OnlineSkyjo({ onLeave }) {
  const room = useOnlineRoom({
    initialState: null,
    reducer: (state, msg) => {
      if (msg.type === "__init__") return msg.game;
      if (!state) return state;
      return skyjoReducer(state, msg);
    },
    maxGuests: 3,
  });
  setLiveNames(room.seatNames(ALL_SEATS));
  const [screen, setScreen] = useState(() => (getInvite() ? "join" : "choose"));
  const [amHost, setAmHost] = usePersistentState("skyjo-online:amHost", null);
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
    room.send({ type: "__init__", game: initSkyjoState(seats) });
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
        <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
          <Layers size={22} color={PAPER} />
        </div>
        <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Jouer en ligne</p>
        <button onClick={() => setScreen("configure")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
          Créer un salon
        </button>
        <button onClick={() => setScreen("join")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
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
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-sm text-center">{room.guestCount}/{pendingCount - 1} autres joueurs connectés</span>
        <button onClick={startGame} disabled={stillNeeded > 0} style={{ background: RED, color: PAPER, ...fontBody, opacity: stillNeeded > 0 ? 0.5 : 1 }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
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
        <span style={fontBody} className="text-sm">Chargement de la partie…</span>
      </div>
    );
  }

  const mySeat = amHost ? "A" : ALL_SEATS[1 + (room.guestIndex ?? 0)];
  const guestsExpected = pendingCount - 1;
  const waitingMessage = amHost && room.guestCount < guestsExpected ? null : null;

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
