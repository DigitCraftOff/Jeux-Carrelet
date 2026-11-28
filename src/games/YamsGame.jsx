import React, { useState } from "react";
import { Dices, Trophy } from "lucide-react";
import GenericOnline from "../components/GenericOnline.jsx";
import NicknamePrompt from "../components/NicknamePrompt.jsx";
import Confetti from "../components/Confetti.jsx";
import Die from "../components/Die.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useProfileName } from "../hooks/useProfileName.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono } from "../theme.js";
import { UPPER, LOWER, ALL, initYams, yamsReducer, aiAct, suggestions, totals, rollDice } from "./yamsEngine.js";

const CSS = `
@keyframes yRing { 0%,100% { box-shadow: 0 0 0 3px rgba(46,125,50,.55), 0 12px 28px rgba(0,0,0,.3);} 50% { box-shadow: 0 0 0 7px rgba(46,125,50,.2), 0 12px 28px rgba(0,0,0,.3);} }
@keyframes yBanner { 0%,100% { transform: scale(1);} 50% { transform: scale(1.025);} }
@keyframes yShake { 0%,100% { transform: rotate(0);} 25% { transform: rotate(-9deg) scale(1.06);} 75% { transform: rotate(9deg) scale(1.06);} }
`;

export function seatLabel(seat, mySeat, state) {
  const name = state.names?.[seat] || `Joueur ${state.seats.indexOf(seat) + 1}`;
  return seat === mySeat ? `${name} (toi)` : name;
}

export function TableView({ state, dispatch, mySeat, waitingMessage }) {
  const myTurn = state.phase === "play" && state.turn === mySeat;
  const [rolling, setRolling] = useState(false);
  const canScore = myTurn && state.rollsLeft < 3;
  const sug = canScore ? suggestions(state.dice) : null;
  const first = state.rollsLeft === 3;

  React.useEffect(() => {
    if (!myTurn) return;
    try { navigator.vibrate?.(60); } catch { /* unsupported */ }
  }, [myTurn, state.turn, state.round]);

  function roll() {
    if (!myTurn || state.rollsLeft <= 0 || rolling) return;
    setRolling(true);
    setTimeout(() => {
      setRolling(false);
      dispatch({ type: "roll", seat: mySeat, values: rollDice() });
    }, 450);
  }

  if (state.phase === "over") {
    const ranking = [...state.seats].sort((a, b) => totals(state.sheets[b]).total - totals(state.sheets[a]).total);
    const iWon = ranking[0] === mySeat;
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-lg rounded-2xl card-shadow p-5 flex flex-col items-center gap-3 text-center relative overflow-hidden">
        <style>{CSS}</style>
        {iWon && <Confetti count={30} />}
        <Trophy size={34} color={GOLD} />
        <p style={{ ...fontDisplay, fontSize: 26 }}>{iWon ? "Tu as gagné !" : `${seatLabel(ranking[0], mySeat, state)} gagne`}</p>
        <div className="w-full flex flex-col gap-1.5">
          {ranking.map((s, i) => {
            const t = totals(state.sheets[s]);
            return (
              <div key={s} style={{ background: i === 0 ? "rgba(217,164,65,.28)" : PAPER_ALT, ...fontMono }} className="rounded-xl px-3 py-2 text-xs flex justify-between">
                <span>{i + 1}. {seatLabel(s, mySeat, state)}</span>
                <span><b>{t.total}</b> pts{t.bonus ? " (bonus ✓)" : ""}</span>
              </div>
            );
          })}
        </div>
        <button onClick={() => dispatch({ type: "newGame" })} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">Nouvelle partie</button>
      </div>
    );
  }

  const cell = (seat, cat) => {
    const v = state.sheets[seat][cat.id];
    const mine = seat === mySeat;
    if (v !== null) return <span style={{ ...fontMono, fontWeight: 700, color: v === 0 ? "#b0a58a" : INK }}>{v}</span>;
    if (mine && canScore) {
      const p = sug[cat.id];
      return (
        <button onClick={() => dispatch({ type: "score", seat: mySeat, catId: cat.id })} style={{ background: p > 0 ? "rgba(46,125,50,.18)" : "rgba(168,69,42,.12)", color: p > 0 ? GREEN_OK : RED, ...fontMono, border: `1.5px dashed ${p > 0 ? GREEN_OK : RED}` }} className="rounded-md px-2 py-0.5 text-xs font-bold active:scale-90 transition">
          {p > 0 ? p : "✗ 0"}
        </button>
      );
    }
    return <span style={{ color: "#d3c7a8" }}>·</span>;
  };

  return (
    <div style={{ background: PAPER, color: INK, animation: myTurn ? "yRing 1.4s ease-in-out infinite" : undefined }} className="w-full max-w-2xl rounded-2xl card-shadow p-3 flex flex-col gap-3">
      <style>{CSS}</style>
      {waitingMessage && <div style={{ background: PAPER_ALT }} className="rounded-lg p-2 text-center"><span style={fontBody} className="text-xs">{waitingMessage}</span></div>}

      {myTurn ? (
        <div style={{ background: "linear-gradient(90deg,#2e7d32,#43a047)", color: "#fff", animation: "yBanner 1.1s ease-in-out infinite" }} className="rounded-xl py-2 text-center shadow-md">
          <span style={{ ...fontDisplay, fontSize: 19, letterSpacing: 1 }}>🎲 À TOI DE JOUER ! · tour {state.round}/13</span>
        </div>
      ) : (
        <div style={{ background: PAPER_ALT, color: "#8d7a52" }} className="rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">Au tour de {seatLabel(state.turn, mySeat, state)} · tour {state.round}/13</span>
        </div>
      )}

      {/* Dice */}
      <div style={{ background: "radial-gradient(ellipse at 50% 30%, #2a6b52 0%, #1f4a3a 70%, #163528 100%)", border: "4px solid #6b5636", boxShadow: "inset 0 3px 12px rgba(0,0,0,.5)" }} className="rounded-2xl p-3 flex flex-col items-center gap-3">
        <div className="flex gap-2.5 justify-center">
          {state.dice.map((d, i) => (
            <div key={i} style={{ animation: rolling && (first || !state.held[i]) ? "yShake .25s infinite" : undefined, opacity: first && !rolling && !state.lastAction ? 0.6 : 1 }}>
              <Die n={rolling && (first || !state.held[i]) ? 1 + ((i * 5 + Date.now() / 90) % 6 | 0) : d} size={50} held={!first && state.held[i]} onClick={myTurn && !first && state.rollsLeft > 0 && !rolling ? () => dispatch({ type: "hold", seat: mySeat, i }) : undefined} />
            </div>
          ))}
        </div>
        {myTurn ? (
          <>
            <button onClick={roll} disabled={state.rollsLeft === 0 || rolling} style={{ background: state.rollsLeft > 0 ? GOLD : "#8a8272", color: INK, ...fontBody, opacity: state.rollsLeft > 0 ? 1 : 0.7 }} className="rounded-xl px-6 py-3 font-bold active:scale-95 transition">
              {first ? "🎲 Lancer les dés" : state.rollsLeft > 0 ? `🎲 Relancer (${state.rollsLeft} restant${state.rollsLeft > 1 ? "s" : ""})` : "Choisis une case ci-dessous"}
            </button>
            {!first && state.rollsLeft > 0 && <span style={{ ...fontBody, color: PAPER_LINE, fontSize: 11 }}>Touche un dé pour le garder, puis relance.</span>}
            {canScore && state.rollsLeft === 0 && <span style={{ ...fontBody, color: PAPER_LINE, fontSize: 11 }}>Plus de lancer : touche la case où inscrire ton score.</span>}
          </>
        ) : (
          <span style={{ ...fontBody, color: PAPER_LINE, fontSize: 12 }}>{seatLabel(state.turn, mySeat, state)} {first ? "va lancer…" : `a lancé (${3 - state.rollsLeft}/3)`}</span>
        )}
      </div>
      {canScore && state.rollsLeft > 0 && <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">Tu peux déjà inscrire ton score dans une case verte si tu es satisfait.</p>}

      {/* Score sheet */}
      <div className="overflow-x-auto rounded-xl" style={{ border: `1px solid ${PAPER_LINE}` }}>
        <table className="w-full text-xs" style={{ ...fontBody, borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: FELT, color: PAPER }}>
              <th className="text-left px-2 py-2" />
              {state.seats.map((s) => (
                <th key={s} className="px-2 py-2 text-center whitespace-nowrap" style={{ background: state.turn === s ? "#2e7d32" : undefined }}>{seatLabel(s, mySeat, state)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {UPPER.map((c) => (
              <tr key={c.id} style={{ borderTop: `1px solid ${PAPER_LINE}` }}>
                <td className="px-2 py-1.5 font-semibold">{c.label}</td>
                {state.seats.map((s) => <td key={s} className="px-2 py-1.5 text-center">{cell(s, c)}</td>)}
              </tr>
            ))}
            <tr style={{ background: PAPER_ALT, ...fontMono }}>
              <td className="px-2 py-1.5">Bonus (63 ⇒ 35)</td>
              {state.seats.map((s) => { const t = totals(state.sheets[s]); return <td key={s} className="px-2 py-1.5 text-center" style={{ color: t.bonus ? GREEN_OK : "#8d7a52" }}>{t.bonus ? "+35" : `${t.upper}/63`}</td>; })}
            </tr>
            {LOWER.map((c) => (
              <tr key={c.id} style={{ borderTop: `1px solid ${PAPER_LINE}` }}>
                <td className="px-2 py-1.5 font-semibold">{c.label}</td>
                {state.seats.map((s) => <td key={s} className="px-2 py-1.5 text-center">{cell(s, c)}</td>)}
              </tr>
            ))}
            <tr style={{ background: FELT, color: PAPER, ...fontMono, fontWeight: 700 }}>
              <td className="px-2 py-2">TOTAL</td>
              {state.seats.map((s) => <td key={s} className="px-2 py-2 text-center">{totals(state.sheets[s]).total}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

const BOT_NAMES = ["Robot Malin", "Bot Rusé", "IA Curieuse", "Bot Éclair", "Bot Zen"];
const SEATS = ["A", "B", "C", "D", "E", "F"];

export function AiYams() {
  const [count, setCount] = usePersistentState("yams-ai:count", null);
  const [state, setState] = usePersistentState("yams-ai:state", null);
  const [myName, setMyName] = useProfileName();
  const [pick, setPick] = useState(2);

  function dispatch(msg) { setState((s) => yamsReducer(s, msg)); }

  React.useEffect(() => {
    if (!state || state.phase !== "play" || state.turn === "A") return;
    const t = setTimeout(() => { const m = aiAct(state, state.turn); if (m) dispatch(m); }, state.rollsLeft === 3 ? 900 : 1000);
    return () => clearTimeout(t);
  }, [state]);

  if (!myName) return <NicknamePrompt onReady={setMyName} subtitle="Ton pseudo apparaîtra à côté de ceux des robots." />;
  if (count === null || !state) {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
        <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center"><Dices size={22} color={PAPER} /></div>
        <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Combien de joueurs au total ?</p>
        <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">Toi, plus des robots pour compléter la table.</p>
        <div className="flex gap-2">
          {[2, 3, 4].map((k) => <button key={k} onClick={() => setPick(k)} style={{ background: pick === k ? FELT : PAPER_LINE, color: pick === k ? PAPER : INK, ...fontMono }} className="w-11 h-11 rounded-lg font-bold">{k}</button>)}
        </div>
        <button onClick={() => {
          setCount(pick);
          const names = { A: myName };
          SEATS.slice(1, pick).forEach((s, i) => (names[s] = BOT_NAMES[i]));
          setState(initYams(SEATS.slice(0, pick), names));
        }} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">Commencer</button>
      </div>
    );
  }
  return <TableView state={state} dispatch={dispatch} mySeat="A" />;
}

export function OnlineYams({ onLeave }) {
  return (
    <GenericOnline
      id="yams"
      icon={<Dices size={22} color={PAPER} />}
      title="Yam's en salon privé"
      maxGuests={5}
      reducer={yamsReducer}
      init={(seats, names) => initYams(seats, names)}
      View={TableView}
      onLeave={onLeave}
    />
  );
}
