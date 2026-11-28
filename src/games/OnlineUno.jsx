import React, { useState } from "react";
import { getInvite } from "../multiplayer/invite.js";
import { Trophy, AlertTriangle, Sparkles, RotateCw, RotateCcw, Megaphone } from "lucide-react";
import NicknamePrompt from "../components/NicknamePrompt.jsx";
import Confetti from "../components/Confetti.jsx";
import { useOnlineRoom } from "../multiplayer/useOnlineRoom.js";
import { RoomCodeCard, ConnectingPulse, PeerStatusChip, ButtonSpinner } from "../multiplayer/OnlineUI.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useProfileName } from "../hooks/useProfileName.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono } from "../theme.js";
import { initUnoState, unoReducer, isPlayable } from "./unoEngine.js";

const COLORS = ["red", "yellow", "green", "blue"];
const COLOR_HEX = { red: "#e53935", yellow: "#fdd835", green: "#43a047", blue: "#1e88e5" };
const COLOR_HEX_LIGHT = { red: "#ff7a72", yellow: "#ffe873", green: "#76d275", blue: "#6ab7ff" };
const COLOR_LABEL = { red: "Rouge", yellow: "Jaune", green: "Vert", blue: "Bleu" };
const ALL_SEATS = ["A", "B", "C", "D", "E"];
const SEAT_NAMES = { A: "Toi", B: "Joueur 2", C: "Joueur 3", D: "Joueur 4", E: "Joueur 5" };

export function seatLabel(seat, mySeat, state) {
  const nm = state?.names?.[seat];
  if (nm) return seat === mySeat ? `${nm} (toi)` : nm;
  return seat === mySeat ? "Toi" : SEAT_NAMES[seat] || seat;
}

function cardLabel(c) {
  if (c.value === "skip") return "⦸";
  if (c.value === "reverse") return "⇄";
  if (c.value === "draw2") return "+2";
  if (c.value === "draw5") return "+5";
  if (c.value === "wild4") return "+4";
  if (c.value === "skipAll") return "⦸⦸";
  return c.value;
}

const UNO_CSS = `
@keyframes unoRing { 0%,100% { box-shadow: 0 0 0 3px rgba(46,125,50,.9), 0 0 18px 4px rgba(46,125,50,.35);} 50% { box-shadow: 0 0 0 3px rgba(102,187,106,1), 0 0 30px 10px rgba(102,187,106,.55);} }
@keyframes unoBanner { 0%,100% { transform: scale(1);} 50% { transform: scale(1.03);} }
@keyframes unoGlow { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,255,255,.6));} 50% { filter: drop-shadow(0 0 9px rgba(255,235,120,.95));} }
@keyframes unoDots { 0%,80%,100% { opacity:.25;} 40% { opacity:1;} }
@keyframes unoPop { 0% { transform: scale(.6) rotate(-8deg); opacity:0;} 100% { transform: scale(1) rotate(0); opacity:1;} }
`;

function Card({ c, size = "normal", onClick, disabled, playable = false, pop = false }) {
  const w = size === "small" ? 42 : size === "tiny" ? 30 : size === "big" ? 78 : 58;
  const h = w * 1.45;
  const isWild = c.color === "wild";
  const base = isWild ? "#1c1c1c" : COLOR_HEX[c.color];
  const label = cardLabel(c);
  const long = label.length > 1;
  const f = w / 58;
  const center = Math.round((long ? 20 : 26) * f);
  const corner = Math.max(7, Math.round(10 * f));
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        width: w,
        height: h,
        background: `linear-gradient(160deg, ${isWild ? "#555" : COLOR_HEX_LIGHT[c.color]} 0%, ${base} 60%)`,
        border: "2.5px solid #faf5e6",
        borderRadius: 10 * Math.max(f, 0.8),
        boxShadow: playable ? "0 6px 0 rgba(0,0,0,0.25), 0 8px 14px rgba(0,0,0,0.3)" : "0 2px 0 rgba(0,0,0,0.25), 0 3px 6px rgba(0,0,0,0.25)",
        color: "#faf5e6",
        opacity: disabled && !playable ? 0.5 : 1,
        filter: disabled && !playable ? "saturate(.55)" : undefined,
        transform: playable ? "translateY(-10px)" : undefined,
        animation: playable ? "unoGlow 1.3s ease-in-out infinite" : pop ? "unoPop .35s ease-out" : undefined,
        position: "relative",
      }}
      className="shrink-0 transition-all active:scale-95"
    >
      <span style={{ position: "absolute", top: 2, left: 4, fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: corner, lineHeight: 1 }}>{label}</span>
      <span style={{ position: "absolute", bottom: 2, right: 4, fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: corner, lineHeight: 1, transform: "rotate(180deg)" }}>{label}</span>
      <span
        style={{
          position: "absolute", left: "50%", top: "50%", width: "78%", height: "58%",
          transform: "translate(-50%,-50%) rotate(-22deg)", borderRadius: "50%",
          background: isWild ? "conic-gradient(#e53935 0 25%, #1e88e5 0 50%, #43a047 0 75%, #fdd835 0)" : "#faf5e6",
          boxShadow: "inset 0 0 0 1.5px rgba(0,0,0,.12)",
        }}
      />
      <span style={{ position: "relative", fontFamily: "'Space Mono', monospace", fontWeight: 800, fontSize: center, color: isWild ? "#fff" : base, textShadow: isWild ? "0 1px 3px rgba(0,0,0,.8)" : "none", letterSpacing: long ? -2 : 0 }}>
        {c.value === "wild" ? <Sparkles size={Math.round(20 * f)} color="#fff" /> : label}
      </span>
    </button>
  );
}

export function TableView({ state, dispatch, mySeat, waitingMessage }) {
  const [pendingWild, setPendingWild] = useState(null);
  const [pendingSeven, setPendingSeven] = useState(null);
  const [unoArmed, setUnoArmed] = useState(false);
  const top = state.discard[state.discard.length - 1];
  const myTurn = state.seats[state.currentIdx] === mySeat;
  const myHand = state.hands[mySeat] || [];
  const others = state.seats.filter((s) => s !== mySeat);
  const rules = state.rules || {};
  const turnKey = `${state.roundNumber}-${state.currentIdx}-${state.discard.length}`;
  const roundOn = !state.roundWinner && !state.gameOver;

  // "It's your turn" cues beyond the banner: a short vibration, and the tab title
  // when the page is in the background.
  React.useEffect(() => {
    if (!myTurn || !roundOn) return;
    try { navigator.vibrate?.(70); } catch { /* unsupported */ }
    const old = document.title;
    if (document.hidden) document.title = "🔔 À toi de jouer !";
    const onVis = () => { if (!document.hidden) document.title = old; };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); document.title = old; };
  }, [myTurn, roundOn, turnKey]);

  function playCard(idx) {
    const card = myHand[idx];
    if (!isPlayable(card, top, state.activeColor, state.pendingStack)) return;
    if (card.color === "wild") {
      setPendingWild(idx);
      return;
    }
    if (rules.sevenZero && card.value === "7" && state.seats.length > 2) {
      setPendingSeven(idx);
      return;
    }
    dispatch({ type: "play", seat: mySeat, cardIndex: idx, uno: unoArmed || undefined });
    setUnoArmed(false);
  }
  function chooseColor(color) {
    const msg = { type: "play", seat: mySeat, cardIndex: pendingWild, chosenColor: color, uno: unoArmed || undefined };
    dispatch(msg);
    setPendingWild(null);
    setUnoArmed(false);
  }
  function chooseSwapTarget(seat) {
    dispatch({ type: "play", seat: mySeat, cardIndex: pendingSeven, swapWithSeat: seat, uno: unoArmed || undefined });
    setPendingSeven(null);
    setUnoArmed(false);
  }
  const mustPlayDrawn = myTurn && state.drawn != null;
  const canPlay = (c) => isPlayable(c, top, state.activeColor, state.pendingStack) && (state.drawn == null || c.id === state.drawn);

  if (state.gameOver) {
    const champion = state.seats.reduce((w, s) => (state.totals[s] > state.totals[w] ? s : w), state.seats[0]);
    const iWon = champion === mySeat;
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-lg rounded-2xl card-shadow p-6 flex flex-col items-center gap-4 text-center relative overflow-hidden">
        {iWon && <Confetti count={28} />}
        <Trophy size={32} color={GOLD} />
        <p style={{ ...fontDisplay, fontSize: 26 }}>{iWon ? "Tu remportes la partie !" : `${seatLabel(champion, mySeat, state)} remporte la partie`}</p>
        <p style={{ ...fontBody, color: "#6b6250" }} className="text-sm">{state.totals[champion]} points</p>
        <div className="flex flex-col gap-1 w-full">
          {[...state.seats].sort((a, b) => state.totals[b] - state.totals[a]).map((s, i) => (
            <div key={s} style={{ background: PAPER_ALT, fontFamily: "'Space Mono', monospace" }} className="rounded-lg px-3 py-1.5 text-xs flex justify-between">
              <span>{i + 1}. {seatLabel(s, mySeat, state)}</span>
              <span>{state.totals[s]}</span>
            </div>
          ))}
        </div>
        <button onClick={() => dispatch({ type: "newGame" })} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-5 py-2.5 font-semibold active:scale-95 transition">
          Nouvelle partie
        </button>
      </div>
    );
  }

  if (state.roundWinner) {
    const iWonRound = state.roundWinner.seat === mySeat;
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-lg rounded-2xl card-shadow p-6 flex flex-col items-center gap-4 text-center">
        <Trophy size={28} color={GOLD} />
        <p style={{ ...fontDisplay, fontSize: 22 }}>{iWonRound ? "Tu remportes la manche !" : `${seatLabel(state.roundWinner.seat, mySeat, state)} remporte la manche`}</p>
        <p style={{ ...fontBody, color: "#6b6250" }} className="text-sm">+{state.roundWinner.points} points empochés</p>
        <div className="flex flex-wrap gap-2 justify-center">
          {state.seats.map((s) => (
            <span key={s} style={{ background: PAPER_ALT, fontFamily: "'Space Mono', monospace" }} className="rounded-full px-3 py-1 text-xs">
              {seatLabel(s, mySeat, state)}: {state.totals[s]}
            </span>
          ))}
        </div>
        <button onClick={() => dispatch({ type: "nextRound" })} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-5 py-2.5 font-semibold active:scale-95 transition">
          Manche suivante
        </button>
      </div>
    );
  }

  return (
    <div
      style={{ background: PAPER, color: INK, animation: myTurn ? "unoRing 1.4s ease-in-out infinite" : undefined }}
      className="w-full max-w-2xl rounded-2xl card-shadow p-4 flex flex-col gap-3"
    >
      <style>{UNO_CSS}</style>
      {waitingMessage && (
        <div style={{ background: PAPER_ALT }} className="rounded-lg p-2 text-center">
          <span style={fontBody} className="text-xs">{waitingMessage}</span>
        </div>
      )}

      {myTurn ? (
        <div
          style={{ background: "linear-gradient(90deg, #2e7d32, #43a047)", color: "#fff", animation: "unoBanner 1.1s ease-in-out infinite" }}
          className="rounded-xl py-2.5 text-center shadow-md"
        >
          <span style={{ ...fontDisplay, fontSize: 20, letterSpacing: 1 }}>🎯 À TOI DE JOUER !</span>
          <div style={{ ...fontBody, fontSize: 11, opacity: 0.9 }}>
            {state.drawn != null ? "Joue la carte piochée ou passe" : state.pendingStack ? "Aggrave la pile ou encaisse" : "Pose une carte brillante ou pioche"}
          </div>
        </div>
      ) : (
        <div style={{ background: PAPER_ALT, color: "#8d7a52" }} className="rounded-lg py-1.5 text-center flex items-center justify-center gap-2">
          <span style={fontBody} className="text-xs font-semibold">Au tour de {seatLabel(state.seats[state.currentIdx], mySeat, state)}</span>
          <span className="flex gap-0.5">
            {[0, 1, 2].map((i) => <span key={i} style={{ width: 4, height: 4, borderRadius: "50%", background: "#8d7a52", animation: `unoDots 1.2s ${i * 0.2}s infinite` }} />)}
          </span>
        </div>
      )}

      <div className="flex items-center justify-center gap-1.5 flex-wrap">
        <span style={{ background: PAPER_ALT, ...fontMono, fontSize: 10 }} className="rounded-full px-2 py-0.5 flex items-center gap-1">
          {state.direction === 1 ? <RotateCw size={10} /> : <RotateCcw size={10} />} Manche {state.roundNumber || 1}
        </span>
        {rules.stacking && <span style={{ background: PAPER_ALT, ...fontMono, fontSize: 10 }} className="rounded-full px-2 py-0.5">Empilement</span>}
        {rules.sevenZero && <span style={{ background: PAPER_ALT, ...fontMono, fontSize: 10 }} className="rounded-full px-2 py-0.5">7-0</span>}
        {rules.brutal && <span style={{ background: RED, color: PAPER, ...fontMono, fontSize: 10 }} className="rounded-full px-2 py-0.5">🔥 Acharné</span>}
        {rules.unoCall && <span style={{ background: PAPER_ALT, ...fontMono, fontSize: 10 }} className="rounded-full px-2 py-0.5">Dire UNO</span>}
      </div>

      {state.unoVulnerable && state.unoVulnerable !== mySeat && (
        <button onClick={() => dispatch({ type: "catchUno", seat: mySeat })} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-lg py-2 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition">
          <Megaphone size={14} /> Contre-UNO ! {seatLabel(state.unoVulnerable, mySeat, state)} n'a pas dit UNO
        </button>
      )}
      {state.unoVulnerable === mySeat && (
        <button onClick={() => dispatch({ type: "sayUno", seat: mySeat })} style={{ background: GOLD, color: INK, ...fontBody }} className="w-full rounded-lg py-2 text-sm font-bold flex items-center justify-center gap-1.5 active:scale-95 transition">
          <Megaphone size={14} /> UNO !
        </button>
      )}

      {/* Opponents strip */}
      <div className="w-full overflow-x-auto">
        <div className="flex gap-2 justify-center" style={{ minWidth: "min-content" }}>
          {others.map((s) => {
            const count = state.hands[s]?.length ?? 0;
            const isTheirTurn = state.seats[state.currentIdx] === s;
            return (
              <div
                key={s}
                style={{ background: isTheirTurn ? "rgba(46,125,50,0.12)" : PAPER_ALT, border: isTheirTurn ? `2px solid ${GREEN_OK}` : "2px solid transparent", animation: isTheirTurn ? "unoRing 1.4s ease-in-out infinite" : undefined }}
                className="rounded-xl px-3 py-2 flex flex-col items-center gap-1 shrink-0"
              >
                <span style={{ ...fontBody, fontSize: 11, fontWeight: 600 }}>{seatLabel(s, mySeat, state)}</span>
                <div className="flex items-center gap-1">
                  <div className="flex -space-x-3">
                    {Array.from({ length: Math.min(count, 4) }).map((_, i) => (
                      <div key={i} style={{ width: 16, height: 22, background: FELT, borderRadius: 3, border: `1.5px solid ${PAPER}` }} />
                    ))}
                  </div>
                  <span style={{ ...fontMono, fontSize: 11 }}>{count}</span>
                  {count === 1 && <AlertTriangle size={12} color={RED} />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {state.pendingStack && (
        <div style={{ background: RED, color: PAPER }} className="w-full rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">
            Pile de +{state.pendingStack.count} en cours ! Joue {state.pendingStack.any ? "un +2, +4 ou +5" : `un ${state.pendingStack.type === "wild4" ? "+4" : "+2"}`} pour l'aggraver, ou pioche pour l'encaisser.
          </span>
        </div>
      )}

      {/* Draw / discard / active color */}
      <div className="flex items-center justify-center gap-4">
        <button
          onClick={() => myTurn && dispatch({ type: "draw", seat: mySeat })}
          disabled={!myTurn || state.drawn != null}
          style={{ background: state.pendingStack ? RED : FELT, color: PAPER, opacity: myTurn && state.drawn == null ? 1 : 0.5 }}
          className="rounded-lg w-16 h-24 text-center px-1 flex flex-col items-center justify-center gap-1 active:scale-95 transition"
        >
          <span style={fontMono} className="text-xs">{state.deck.length}</span>
          <span style={{ ...fontBody, fontSize: 10 }}>{state.pendingStack ? `Encaisser +${state.pendingStack.count}` : rules.brutal ? "Piocher jusqu'à jouable" : "Piocher"}</span>
        </button>
        <div style={{ filter: `drop-shadow(0 0 14px ${COLOR_HEX[state.activeColor]})` }}>
          <Card key={top.id} c={top} size="big" pop disabled />
        </div>
        <div className="flex flex-col items-center gap-1">
          <div style={{ background: COLOR_HEX[state.activeColor], width: 34, height: 34, borderRadius: "50%", border: "3px solid #faf5e6", boxShadow: `0 0 12px ${COLOR_HEX[state.activeColor]}` }} title={COLOR_LABEL[state.activeColor]} />
          <span style={{ ...fontBody, fontSize: 10, color: "#6b6250" }}>{COLOR_LABEL[state.activeColor]}</span>
        </div>
      </div>

      {mustPlayDrawn && pendingWild === null && pendingSeven === null && (
        <div className="flex flex-col items-center gap-1.5">
          <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">Tu as pioché une carte jouable : joue-la, ou garde-la.</span>
          <button onClick={() => dispatch({ type: "pass", seat: mySeat })} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="rounded-lg px-4 py-2 text-xs font-semibold active:scale-95 transition">
            Passer mon tour
          </button>
        </div>
      )}

      {rules.unoCall && myTurn && myHand.length === 2 && pendingWild === null && pendingSeven === null && (
        <button onClick={() => setUnoArmed((v) => !v)} style={{ background: unoArmed ? GOLD : PAPER_LINE, color: INK, ...fontBody }} className="self-center rounded-full px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition">
          <Megaphone size={13} /> {unoArmed ? "UNO annoncé !" : "Dire UNO avant de jouer"}
        </button>
      )}

      {pendingWild !== null && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2">
          <span style={fontBody} className="text-xs opacity-70">Choisis une couleur</span>
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button key={c} onClick={() => chooseColor(c)} style={{ background: COLOR_HEX[c], width: 42, height: 42 }} className="rounded-full border-2 active:scale-90 transition" title={COLOR_LABEL[c]} />
            ))}
          </div>
        </div>
      )}

      {pendingSeven !== null && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2">
          <span style={fontBody} className="text-xs opacity-70">Échange ta main avec qui ?</span>
          <div className="flex gap-2 flex-wrap justify-center">
            {others.map((s) => (
              <button key={s} onClick={() => chooseSwapTarget(s)} style={{ background: FELT, color: PAPER, ...fontBody }} className="rounded-lg px-3 py-2 text-xs font-semibold active:scale-95 transition">
                {seatLabel(s, mySeat, state)} ({state.hands[s]?.length ?? 0})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* My hand */}
      <div className="flex flex-col items-center gap-1">
        <span style={{ ...fontBody, fontSize: 10, color: "#8d7a52" }}>Ta main</span>
        <div className="overflow-x-auto w-full pb-1">
          <div className="flex gap-1.5 justify-center flex-wrap">
            {myHand.map((c, i) => (
              <Card key={c.id} c={c} onClick={() => myTurn && playCard(i)} playable={myTurn && canPlay(c) && pendingWild === null && pendingSeven === null} disabled={!myTurn || !canPlay(c) || pendingWild !== null || pendingSeven !== null} />
            ))}
          </div>
        </div>
      </div>

      {myTurn && state.drawn == null && myHand.every((c) => !isPlayable(c, top, state.activeColor, state.pendingStack)) && pendingWild === null && pendingSeven === null && (
        <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">{state.pendingStack ? "Aucune carte pour aggraver la pile — pioche pour l'encaisser." : "Aucune carte jouable — pioche pour continuer."}</p>
      )}
    </div>
  );
}

function OnlineConfigure({ onCreate, onGoJoin, onBack }) {
  const [stacking, setStacking] = useState(false);
  const [sevenZero, setSevenZero] = useState(false);
  const [unoCall, setUnoCall] = useState(false);
  const [brutal, setBrutal] = useState(false);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <Sparkles size={22} color={PAPER} />
      </div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Créer un salon</p>
      <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">2 à 5 joueurs, chacun sur son appareil. Ta main reste privée, comme au vrai Uno.</p>

      <div className="w-full flex flex-col gap-2">
        <button onClick={() => setStacking((v) => !v)} style={{ background: stacking ? FELT : PAPER_LINE, color: stacking ? PAPER : INK }} className="w-full rounded-xl px-3 py-2.5 flex items-center justify-between text-left active:scale-95 transition">
          <span style={fontBody} className="text-xs font-semibold">Empilement (+2/+4 en chaîne)</span>
          <span style={{ ...fontMono, fontSize: 11 }}>{stacking ? "Activé" : "Désactivé"}</span>
        </button>
        <button onClick={() => setSevenZero((v) => !v)} style={{ background: sevenZero ? FELT : PAPER_LINE, color: sevenZero ? PAPER : INK }} className="w-full rounded-xl px-3 py-2.5 flex items-center justify-between text-left active:scale-95 transition">
          <span style={fontBody} className="text-xs font-semibold">Règle du 7-0</span>
          <span style={{ ...fontMono, fontSize: 11 }}>{sevenZero ? "Activé" : "Désactivé"}</span>
        </button>
        <button onClick={() => setBrutal((v) => !v)} style={{ background: brutal ? RED : PAPER_LINE, color: brutal ? PAPER : INK }} className="w-full rounded-xl px-3 py-2.5 flex items-center justify-between text-left active:scale-95 transition">
          <span style={fontBody} className="text-xs font-semibold">🔥 Mode ultra acharné</span>
          <span style={{ ...fontMono, fontSize: 11 }}>{brutal ? "Activé" : "Désactivé"}</span>
        </button>
        <button onClick={() => setUnoCall((v) => !v)} style={{ background: unoCall ? FELT : PAPER_LINE, color: unoCall ? PAPER : INK }} className="w-full rounded-xl px-3 py-2.5 flex items-center justify-between text-left active:scale-95 transition">
          <span style={fontBody} className="text-xs font-semibold">Dire « UNO » (sinon +2)</span>
          <span style={{ ...fontMono, fontSize: 11 }}>{unoCall ? "Activé" : "Désactivé"}</span>
        </button>
      </div>

      <button onClick={() => onCreate({ stacking: stacking || brutal, sevenZero, unoCall, brutal })} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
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

export default function OnlineUno({ onLeave }) {
  const room = useOnlineRoom({
    initialState: null,
    reducer: (state, msg) => {
      if (msg.type === "__init__") return msg.game;
      if (!state) return state;
      return unoReducer(state, msg);
    },
    maxGuests: 4,
  });
  const [screen, setScreen] = useState(() => (getInvite() ? "join" : "choose")); // choose | configure | join | waiting-host | waiting-guest | playing
  const [amHost, setAmHost] = usePersistentState("uno-online:amHost", null);
  const [myName, setMyName] = useProfileName();
  const mySeatForName = amHost ? "A" : ALL_SEATS[1 + (room.guestIndex ?? 0)];

  // Announce our pseudo once the shared game exists (the reducer dedupes clashing names).
  React.useEffect(() => {
    if (room.roomData && myName && room.roomData.names?.[mySeatForName] === undefined) {
      room.send({ type: "setName", seat: mySeatForName, name: myName });
    }
  }, [room.roomData, myName, mySeatForName]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pendingRules, setPendingRules] = useState({ stacking: false, sevenZero: false, unoCall: false, brutal: false });

  React.useEffect(() => {
    if (screen === "waiting-guest" && room.roomData) setScreen("playing");
  }, [screen, room.roomData]);

  async function handleCreate(rules) {
    const code = await room.create();
    if (code) {
      setAmHost(true);
      setPendingRules(rules);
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
    const totalPlayers = 1 + room.guestCount;
    room.send({ type: "__init__", game: initUnoState(ALL_SEATS.slice(0, totalPlayers), pendingRules, { A: myName }) });
    setScreen("playing");
  }
  function cancelToChoose() {
    room.leave();
    setAmHost(null);
    setScreen("choose");
  }

  if (!myName) {
    return <NicknamePrompt onReady={setMyName} subtitle="Ton pseudo sera visible des autres joueurs." />;
  }

  if (screen === "choose") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
        <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
          <Sparkles size={22} color={PAPER} />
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
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-5">
        <RoomCodeCard code={room.code} />
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-sm text-center">{room.guestCount} joueur(s) rejoint(s) (max 4)</span>
        <button onClick={startGame} disabled={room.guestCount < 1} style={{ background: RED, color: PAPER, ...fontBody, opacity: room.guestCount < 1 ? 0.5 : 1 }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
          {room.guestCount < 1 ? "En attente d'au moins 1 joueur…" : `Commencer avec ${room.guestCount + 1} joueurs`}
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

  const mySeat = mySeatForName;
  const guestsExpected = room.roomData.seats.length - 1;
  const waitingMessage = amHost && room.guestCount < guestsExpected ? `${room.guestCount}/${guestsExpected} autres joueurs connectés` : null;

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <PeerStatusChip connected code={room.code} players={room.playerNames} myIndex={room.myIndex} />
      <TableView state={room.roomData} dispatch={room.send} mySeat={mySeat} waitingMessage={waitingMessage} />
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
