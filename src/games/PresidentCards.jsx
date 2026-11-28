import React, { useState } from "react";
import { Crown, Trophy } from "lucide-react";
import GenericOnline from "../components/GenericOnline.jsx";
import NicknamePrompt from "../components/NicknamePrompt.jsx";
import Confetti from "../components/Confetti.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useProfileName } from "../hooks/useProfileName.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono } from "../theme.js";
import { RANKS, SUITS, initPresidentCards, presidentCardsReducer, aiAct, checkPlay, legalPlays } from "./presidentCardsEngine.js";

const CSS = `
@keyframes prRing { 0%,100% { box-shadow: 0 0 0 3px rgba(46,125,50,.55), 0 12px 28px rgba(0,0,0,.3);} 50% { box-shadow: 0 0 0 7px rgba(46,125,50,.2), 0 12px 28px rgba(0,0,0,.3);} }
@keyframes prBanner { 0%,100% { transform: scale(1);} 50% { transform: scale(1.025);} }
@keyframes prPop { 0% { transform: translateY(14px) scale(.85); opacity: 0;} 100% { transform: none; opacity: 1;} }
`;

const TITLE_ICON = { "Président": "👑", "Vice-Président": "🎩", "Neutre": "😐", "Vice-Trou du Cul": "😬", "Trou du Cul": "💩" };

export function seatLabel(seat, mySeat, state) {
  const name = state.names?.[seat] || `Joueur ${state.seats.indexOf(seat) + 1}`;
  return seat === mySeat ? `${name} (toi)` : name;
}

export function PlayingCard({ card, size = "hand", selected, dim, onClick }) {
  const big = size === "hand";
  const w = big ? 52 : 40;
  const h = big ? 74 : 56;
  const red = card.s === 1 || card.s === 2;
  const color = red ? "#b3321f" : "#1f2a24";
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      style={{
        width: w, height: h, borderRadius: 8, flexShrink: 0,
        background: "linear-gradient(170deg,#fffdf7,#f3ead3)",
        border: selected ? `2.5px solid ${GOLD}` : "1px solid #cdbf9a",
        boxShadow: selected ? "0 10px 16px rgba(0,0,0,.4), 0 0 0 3px rgba(217,164,65,.4)" : "0 3px 6px rgba(0,0,0,.28)",
        transform: selected ? "translateY(-12px)" : "none",
        opacity: dim ? 0.45 : 1,
        color, transition: "transform .12s, opacity .12s",
        animation: "prPop .25s ease-out",
      }}
      className="flex flex-col items-center justify-center relative"
    >
      <span style={{ ...fontMono, fontWeight: 700, fontSize: big ? 22 : 17, lineHeight: 1 }}>{RANKS[card.p]}</span>
      <span style={{ fontSize: big ? 22 : 17, lineHeight: 1 }}>{SUITS[card.s]}</span>
    </Tag>
  );
}

export function TableView({ state, dispatch, mySeat, waitingMessage }) {
  const [sel, setSel] = useState([]);
  const myTurn = state.phase === "play" && state.turn === mySeat;
  const hand = state.hands[mySeat] || [];
  const legal = myTurn ? legalPlays(state, mySeat) : [];
  const legalRanks = new Set(legal.map((ids) => hand.find((c) => c.id === ids[0])?.p));
  const myEx = state.phase === "exchange" ? state.exchange.find((e) => e.seat === mySeat) : null;

  React.useEffect(() => { setSel([]); }, [state.actionId, state.phase, state.roundNo]);
  React.useEffect(() => {
    if (!myTurn) return;
    try { navigator.vibrate?.(60); } catch { /* unsupported */ }
  }, [myTurn, state.actionId]);

  function tap(card) {
    if (myEx) {
      setSel((cur) => (cur.includes(card.id) ? cur.filter((x) => x !== card.id) : cur.length < myEx.n ? [...cur, card.id] : cur));
      return;
    }
    if (!myTurn) return;
    if (state.pile) {
      if (!legalRanks.has(card.p)) return;
      // Auto-pick the exact number of cards needed, starting with the tapped one.
      const same = hand.filter((c) => c.p === card.p);
      const ordered = [card, ...same.filter((c) => c.id !== card.id)].slice(0, state.pile.n);
      setSel(ordered.map((c) => c.id));
      return;
    }
    setSel((cur) => {
      if (cur.includes(card.id)) return cur.filter((x) => x !== card.id);
      const first = hand.find((c) => c.id === cur[0]);
      return first && first.p !== card.p ? [card.id] : [...cur, card.id];
    });
  }

  if (state.phase === "roundEnd") {
    const order = state.finished;
    const iFirst = order[0] === mySeat;
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-lg rounded-2xl card-shadow p-5 flex flex-col items-center gap-3 text-center relative overflow-hidden">
        <style>{CSS}</style>
        {iFirst && <Confetti count={30} />}
        <Trophy size={32} color={GOLD} />
        <p style={{ ...fontDisplay, fontSize: 24 }}>Manche {state.roundNo} terminée</p>
        <div className="w-full flex flex-col gap-1.5">
          {order.map((s, i) => (
            <div key={s} style={{ background: i === 0 ? "rgba(217,164,65,.28)" : PAPER_ALT, ...fontMono }} className="rounded-xl px-3 py-2 text-xs flex justify-between items-center">
              <span>{TITLE_ICON[state.lastTitles[s]]} {seatLabel(s, mySeat, state)} · <b>{state.lastTitles[s]}</b></span>
              <span>
                <span style={{ color: state.lastRoundDelta[s] >= 0 ? GREEN_OK : RED }}>{state.lastRoundDelta[s] > 0 ? "+" : ""}{state.lastRoundDelta[s]}</span>
                <span style={{ color: "#8d7a52" }}> → {state.scores[s]} pts</span>
              </span>
            </div>
          ))}
        </div>
        <button onClick={() => dispatch({ type: "nextRound" })} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
          Manche suivante (échange de cartes)
        </button>
        <button onClick={() => dispatch({ type: "newGame" })} style={{ background: "transparent", color: "#8d7a52", ...fontBody }} className="text-xs underline">
          Repartir de zéro
        </button>
      </div>
    );
  }

  const lastTitle = (s) => (state.lastTitles && state.lastTitles[s] ? TITLE_ICON[state.lastTitles[s]] : "");
  const canPlay = myTurn && sel.length > 0 && checkPlay(state, mySeat, sel).ok;
  const la = state.lastAction;

  return (
    <div style={{ background: PAPER, color: INK, animation: myTurn || myEx ? "prRing 1.4s ease-in-out infinite" : undefined }} className="w-full max-w-2xl rounded-2xl card-shadow p-3 flex flex-col gap-3">
      <style>{CSS}</style>
      {waitingMessage && <div style={{ background: PAPER_ALT }} className="rounded-lg p-2 text-center"><span style={fontBody} className="text-xs">{waitingMessage}</span></div>}

      {myTurn || myEx ? (
        <div style={{ background: "linear-gradient(90deg,#2e7d32,#43a047)", color: "#fff", animation: "prBanner 1.1s ease-in-out infinite" }} className="rounded-xl py-2 text-center shadow-md">
          <span style={{ ...fontDisplay, fontSize: 19, letterSpacing: 1 }}>{myEx ? `🎁 DONNE ${myEx.n} CARTE${myEx.n > 1 ? "S" : ""} À ${seatLabel(myEx.to, mySeat, state).toUpperCase()}` : state.pile ? "🎯 À TOI DE JOUER !" : "🎯 À TOI D'OUVRIR !"}</span>
        </div>
      ) : (
        <div style={{ background: PAPER_ALT, color: "#8d7a52" }} className="rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">{state.phase === "exchange" ? "Échange de cartes en cours…" : `Au tour de ${seatLabel(state.turn, mySeat, state)}…`}</span>
        </div>
      )}

      <div className="w-full overflow-x-auto py-1">
        <div className="flex gap-2" style={{ minWidth: "min-content", margin: "0 auto", width: "max-content" }}>
          {state.seats.map((s) => {
            const active = state.phase === "play" && state.turn === s;
            const outRank = state.finished.indexOf(s);
            return (
              <div key={s} style={{ background: active ? "rgba(46,125,50,.14)" : PAPER_ALT, border: active ? `2px solid ${GREEN_OK}` : "2px solid transparent", opacity: state.hands[s].length === 0 ? 0.55 : 1 }} className="rounded-2xl px-3 py-1.5 flex flex-col items-center shrink-0">
                <span style={{ ...fontBody, fontSize: 12, fontWeight: 700 }}>{lastTitle(s)} {seatLabel(s, mySeat, state)}</span>
                <span style={{ ...fontMono, fontSize: 10, color: "#8d7a52" }}>
                  {outRank >= 0 ? `sorti n°${outRank + 1}` : state.passed.includes(s) ? "passe" : `${state.hands[s].length} cartes`} · {state.scores[s]} pts
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ background: "radial-gradient(ellipse at 50% 30%, #2a6b52 0%, #1f4a3a 70%, #163528 100%)", border: "4px solid #6b5636", boxShadow: "inset 0 3px 12px rgba(0,0,0,.5)", minHeight: 140 }} className="rounded-2xl p-3 flex flex-col items-center justify-center gap-2">
        {state.pile ? (
          <>
            <div className="flex gap-1.5 justify-center flex-wrap">
              {state.pile.cards.map((c) => <PlayingCard key={c.id} card={c} size="table" />)}
            </div>
            <span style={{ ...fontBody, color: PAPER_LINE, fontSize: 11 }}>posé par {seatLabel(state.pile.by, mySeat, state)} · il faut {state.pile.n} carte{state.pile.n > 1 ? "s" : ""} plus forte{state.pile.n > 1 ? "s" : ""}</span>
          </>
        ) : (
          <span style={{ ...fontBody, color: "rgba(250,243,228,.75)", fontSize: 13 }} className="text-center">
            {la && la.type === "play" && la.clear ? `${seatLabel(la.seat, mySeat, state)} a coupé avec un 2 !` : "Table vide"}
            <br /><span style={{ fontSize: 11 }}>Celui qui ouvre choisit 1 carte, une paire, un brelan…</span>
          </span>
        )}
        {la && la.type === "pass" && <span style={{ ...fontMono, color: PAPER_LINE, fontSize: 10 }}>{seatLabel(la.seat, mySeat, state)} passe</span>}
      </div>

      <div className="flex flex-col gap-1.5">
        <span style={{ ...fontBody, fontSize: 12, fontWeight: 700 }}>Ta main <span style={{ ...fontMono, color: "#8d7a52" }}>({hand.length})</span></span>
        <div style={{ background: "linear-gradient(180deg,#9a7747,#6b4f2d)", border: "3px solid #3f2d17", borderRadius: 14, boxShadow: "inset 0 4px 8px rgba(0,0,0,.4)" }} className="p-3 pt-5 flex flex-wrap gap-1.5 justify-center">
          {hand.map((c) => (
            <PlayingCard key={c.id} card={c} selected={sel.includes(c.id)} dim={myTurn && state.pile && !legalRanks.has(c.p)} onClick={myTurn || myEx ? () => tap(c) : undefined} />
          ))}
        </div>
      </div>

      {myEx && (
        <button onClick={() => dispatch({ type: "give", seat: mySeat, ids: sel })} disabled={sel.length !== myEx.n} style={{ background: sel.length === myEx.n ? FELT : "#9a9080", color: "#fff", ...fontBody, opacity: sel.length === myEx.n ? 1 : 0.75 }} className="w-full rounded-2xl py-3.5 font-bold active:scale-95 transition">
          Donner {sel.length}/{myEx.n}
        </button>
      )}
      {myEx && <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">Tu as reçu : {myEx.got.map((c) => `${RANKS[c.p]}${SUITS[c.s]}`).join(" ")}. Donne tes cartes les plus faibles.</p>}

      {myTurn && (
        <div className="flex gap-2">
          <button onClick={() => dispatch({ type: "play", seat: mySeat, ids: sel })} disabled={!canPlay} style={{ background: canPlay ? "linear-gradient(90deg,#2e7d32,#43a047)" : "#9a9080", color: "#fff", ...fontBody, opacity: canPlay ? 1 : 0.75 }} className="flex-1 rounded-2xl py-3.5 font-bold active:scale-95 transition">
            Jouer{sel.length ? ` (${sel.length})` : ""}
          </button>
          {state.pile && (
            <button onClick={() => dispatch({ type: "pass", seat: mySeat })} style={{ background: FELT, color: PAPER, ...fontBody }} className="rounded-2xl px-6 py-3.5 font-semibold active:scale-95 transition">
              Passer
            </button>
          )}
        </div>
      )}
      {myTurn && sel.length > 0 && !canPlay && <p style={{ ...fontBody, color: RED }} className="text-xs text-center">{checkPlay(state, mySeat, sel).reason}</p>}
    </div>
  );
}

const BOT_NAMES = ["Robot Malin", "Bot Rusé", "IA Curieuse", "Bot Éclair", "Bot Zen"];
const SEATS = ["A", "B", "C", "D", "E", "F"];

function Picker({ onPick }) {
  const [n, setN] = useState(4);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center"><Crown size={22} color={PAPER} /></div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Combien de joueurs au total ?</p>
      <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">Toi, plus des robots pour compléter la table.</p>
      <div className="flex gap-2">
        {[3, 4, 5, 6].map((k) => (
          <button key={k} onClick={() => setN(k)} style={{ background: n === k ? FELT : PAPER_LINE, color: n === k ? PAPER : INK, ...fontMono }} className="w-11 h-11 rounded-lg font-bold">{k}</button>
        ))}
      </div>
      <button onClick={() => onPick(n)} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">Commencer</button>
    </div>
  );
}

export function AiPresident() {
  const [count, setCount] = usePersistentState("president-ai:count", null);
  const [state, setState] = usePersistentState("president-ai:state", null);
  const [myName, setMyName] = useProfileName();

  function dispatch(msg) { setState((s) => presidentCardsReducer(s, msg)); }

  React.useEffect(() => {
    if (!state) return;
    // Human gives cards during the exchange; bots give automatically.
    const bot = state.phase === "exchange" ? state.exchange.find((e) => e.seat !== "A")?.seat : state.phase === "play" && state.turn !== "A" ? state.turn : null;
    if (!bot) return;
    const t = setTimeout(() => { const m = aiAct(state, bot); if (m) dispatch(m); }, state.phase === "exchange" ? 300 : 850);
    return () => clearTimeout(t);
  }, [state]);

  if (!myName) return <NicknamePrompt onReady={setMyName} subtitle="Ton pseudo apparaîtra à côté de ceux des robots." />;
  if (count === null || !state) {
    return (
      <Picker onPick={(n) => {
        setCount(n);
        const names = { A: myName };
        SEATS.slice(1, n).forEach((s, i) => (names[s] = BOT_NAMES[i]));
        setState(initPresidentCards(SEATS.slice(0, n), names));
      }} />
    );
  }
  return <TableView state={state} dispatch={dispatch} mySeat="A" />;
}

export function OnlinePresidentCards({ onLeave }) {
  return (
    <GenericOnline
      id="president"
      icon={<Crown size={22} color={PAPER} />}
      title="Président en salon privé"
      maxGuests={5}
      reducer={presidentCardsReducer}
      init={(seats, names) => initPresidentCards(seats, names)}
      View={TableView}
      onLeave={onLeave}
    />
  );
}
