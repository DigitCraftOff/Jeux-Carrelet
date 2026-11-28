import React, { useState, useRef } from "react";
import { Timer, Trophy, SkipForward } from "lucide-react";
import GenericOnline from "../components/GenericOnline.jsx";
import NicknamePrompt from "../components/NicknamePrompt.jsx";
import Confetti from "../components/Confetti.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useProfileName } from "../hooks/useProfileName.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono } from "../theme.js";
import { CARDS, isMatch } from "./timesUpCards.js";
import { TURN_SECONDS, ROUND_NAMES, initTeamGame, teamReducer, initSoloGame, soloReducer, clueFor, botCount, clueLeaks } from "./timesUpEngine.js";

const CSS = `
@keyframes tuPop { 0% { transform: scale(.8); opacity: 0;} 100% { transform: none; opacity: 1;} }
@keyframes tuBanner { 0%,100% { transform: scale(1);} 50% { transform: scale(1.03);} }
@keyframes tuFound { 0% { transform: translateY(8px); opacity: 0;} 20% { opacity: 1;} 100% { transform: translateY(-6px); opacity: 0;} }
`;

const ROUND_HELP = [
  "Fais deviner en parlant librement — sans prononcer le nom !",
  "Un seul mot pour faire deviner. Pas un de plus !",
  "Plus de mots : mime, bruitages et gestes uniquement !",
];

function useCountdown(turnId, active, onEnd) {
  const [left, setLeft] = useState(TURN_SECONDS);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  React.useEffect(() => {
    if (!active) return;
    const end = Date.now() + TURN_SECONDS * 1000;
    setLeft(TURN_SECONDS);
    let fired = false;
    const t = setInterval(() => {
      const l = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(l);
      if (l === 0 && !fired) {
        fired = true;
        clearInterval(t);
        endRef.current?.();
      }
    }, 200);
    return () => clearInterval(t);
  }, [turnId, active]);
  return left;
}

function TimerRing({ left }) {
  const low = left <= 7;
  return (
    <div style={{ width: 64, height: 64, borderRadius: "50%", background: low ? RED : FELT, color: PAPER, border: `4px solid ${low ? "#f3b9a8" : GOLD}`, ...fontMono, fontSize: 26, fontWeight: 700, animation: low ? "tuBanner .6s infinite" : undefined }} className="flex items-center justify-center shrink-0">
      {left}
    </div>
  );
}

function RoundBadge({ round }) {
  return (
    <div style={{ background: FELT, color: PAPER }} className="rounded-xl px-3 py-2 text-center">
      <span style={{ ...fontMono, fontSize: 10, letterSpacing: 1, color: GOLD }}>MANCHE {round}/3</span>
      <div style={{ ...fontDisplay, fontSize: 22 }}>{ROUND_NAMES[round - 1]}</div>
      <span style={{ ...fontBody, fontSize: 11, color: PAPER_LINE }}>{ROUND_HELP[round - 1]}</span>
    </div>
  );
}

function ScoreStrip({ seats, scores, names, mySeat, highlight }) {
  return (
    <div className="flex gap-2 justify-center flex-wrap">
      {seats.map((s) => (
        <div key={s} style={{ background: highlight === s ? "rgba(46,125,50,.15)" : PAPER_ALT, border: highlight === s ? `2px solid ${GREEN_OK}` : "2px solid transparent" }} className="rounded-xl px-3 py-1.5 text-center">
          <div style={{ ...fontBody, fontSize: 11, fontWeight: 700 }}>{names[s]}{s === mySeat ? " (toi)" : ""}</div>
          <div style={{ ...fontMono, fontSize: 16, fontWeight: 700 }}>{scores[s]}</div>
        </div>
      ))}
    </div>
  );
}

function Cardback({ children, bg = PAPER }) {
  return <div style={{ background: bg, color: INK }} className="w-full max-w-md rounded-2xl card-shadow p-4 flex flex-col gap-3">{children}</div>;
}

function GuessBox({ card, onGuess, disabled, placeholder = "Ta réponse…" }) {
  const [val, setVal] = useState("");
  const ref = useRef(null);
  React.useEffect(() => { setVal(""); ref.current?.focus(); }, [card?.id]);
  return (
    <input
      ref={ref}
      value={val}
      disabled={disabled}
      autoFocus
      autoComplete="off"
      autoCapitalize="off"
      onChange={(e) => {
        const v = e.target.value;
        setVal(v);
        if (card && isMatch(card, v)) onGuess(v);
      }}
      onKeyDown={(e) => { if (e.key === "Enter" && val) onGuess(val); }}
      placeholder={placeholder}
      style={{ ...fontBody, border: `2.5px solid ${FELT}`, background: "#fff", fontSize: 20 }}
      className="w-full rounded-xl px-4 py-3 outline-none text-center"
    />
  );
}

function FinalBoard({ seats, scores, names, mySeat, onAgain }) {
  const ranking = [...seats].sort((a, b) => scores[b] - scores[a]);
  const iWon = ranking[0] === mySeat || (scores[mySeat] === scores[ranking[0]]);
  return (
    <Cardback>
      {iWon && <Confetti count={30} />}
      <div className="flex flex-col items-center gap-2 text-center">
        <Trophy size={34} color={GOLD} />
        <p style={{ ...fontDisplay, fontSize: 26 }}>{scores[ranking[0]] === scores[ranking[1]] ? "Égalité parfaite !" : ranking[0] === mySeat ? "Tu as gagné !" : `${names[ranking[0]]} gagne !`}</p>
      </div>
      {ranking.map((s, i) => (
        <div key={s} style={{ background: i === 0 ? "rgba(217,164,65,.28)" : PAPER_ALT, ...fontMono }} className="rounded-xl px-3 py-2 text-xs flex justify-between">
          <span>{i + 1}. {names[s]}{s === mySeat ? " (toi)" : ""}</span><b>{scores[s]} pts</b>
        </div>
      ))}
      <button onClick={onAgain} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">Rejouer avec de nouvelles cartes</button>
    </Cardback>
  );
}

// ------------------------------------------------------------------ Solo
export function SoloView({ state, dispatch }) {
  const seats = ["A", "B"];
  const card = CARDS[state.pile[0]];
  const left = useCountdown(state.turnId, state.phase === "turn", () => dispatch({ type: "endTurn", turnId: state.turnId }));
  const [flash, setFlash] = useState(null);

  React.useEffect(() => {
    if (state.lastFound) {
      setFlash(state.lastFound);
      const t = setTimeout(() => setFlash(null), 900);
      return () => clearTimeout(t);
    }
  }, [state.lastFound?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (state.phase !== "bot") return;
    const t = setTimeout(() => dispatch({ type: "botTurn", count: botCount(state.round, state.pile.length) }), 2000);
    return () => clearTimeout(t);
  }, [state.phase, state.turnId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.phase === "over") return <FinalBoard seats={seats} scores={state.scores} names={state.names} mySeat="A" onAgain={() => dispatch({ type: "newGame" })} />;

  return (
    <Cardback>
      <style>{CSS}</style>
      <RoundBadge round={state.round} />
      <ScoreStrip seats={seats} scores={state.scores} names={state.names} mySeat="A" highlight={state.phase === "bot" ? "B" : state.phase === "turn" ? "A" : null} />

      {state.phase === "ready" && (
        <div className="flex flex-col gap-3 items-center text-center">
          {state.botLast && <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs">L'ordi a trouvé {state.botLast.length} carte{state.botLast.length > 1 ? "s" : ""}{state.botLast.length ? ` : ${state.botLast.join(", ")}` : ""}.</p>}
          <p style={{ ...fontBody }} className="text-sm">À toi ! L'ordi te donne un indice, tu tapes la réponse. <b>{state.pile.length}</b> carte{state.pile.length > 1 ? "s" : ""} restante{state.pile.length > 1 ? "s" : ""}.</p>
          <button onClick={() => dispatch({ type: "startTurn" })} style={{ background: "linear-gradient(90deg,#2e7d32,#43a047)", color: "#fff", ...fontBody }} className="w-full rounded-2xl py-4 text-lg font-bold active:scale-95 transition">▶ C'est parti ! ({TURN_SECONDS} s)</button>
        </div>
      )}

      {state.phase === "turn" && (
        <div className="flex flex-col gap-3 items-center">
          <div className="flex items-center gap-3 w-full">
            <TimerRing left={left} />
            <div style={{ background: PAPER_ALT, minHeight: 64 }} className="flex-1 rounded-xl p-3 flex flex-col justify-center text-center relative">
              <span style={{ ...fontMono, fontSize: 9, color: "#8d7a52" }}>INDICE · {state.pile.length} carte{state.pile.length > 1 ? "s" : ""} restante{state.pile.length > 1 ? "s" : ""}</span>
              <span style={{ ...fontBody, fontWeight: 600, fontSize: state.round === 3 ? 28 : 15 }}>{clueFor(card, state.round)}</span>
            </div>
          </div>
          <GuessBox card={card} onGuess={(v) => dispatch({ type: "guess", text: v })} />
          {flash && <span style={{ ...fontBody, color: GREEN_OK, animation: "tuFound .9s forwards", fontWeight: 700 }}>✔ {flash.name} !</span>}
          <button onClick={() => dispatch({ type: "skip" })} disabled={state.pile.length < 2} style={{ background: PAPER_LINE, color: INK, ...fontBody, opacity: state.pile.length < 2 ? 0.5 : 1 }} className="rounded-xl px-5 py-2 text-sm font-semibold flex items-center gap-1.5 active:scale-95 transition"><SkipForward size={14} /> Passer cette carte</button>
        </div>
      )}

      {state.phase === "bot" && (
        <div className="flex flex-col items-center gap-2 py-4">
          <span style={{ fontSize: 40, animation: "tuBanner 0.8s infinite" }}>🤖</span>
          <span style={{ ...fontBody }} className="text-sm font-semibold">L'ordi joue son tour…</span>
        </div>
      )}

      {state.phase === "roundEnd" && (
        <div className="flex flex-col items-center gap-3 text-center">
          <p style={{ ...fontDisplay, fontSize: 22 }}>Manche {state.round} terminée !</p>
          <p style={{ ...fontMono, fontSize: 12 }}>Toi {state.roundScores.A} · Ordi {state.roundScores.B}</p>
          <button onClick={() => dispatch({ type: "nextRound" })} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
            {state.round >= 3 ? "Voir le résultat final" : `Manche ${state.round + 1} : ${ROUND_NAMES[state.round]}`}
          </button>
          {state.round < 3 && <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs">Mêmes cartes, mais avec moins d'indices — retiens-les !</p>}
        </div>
      )}
    </Cardback>
  );
}

export function AiTimesUp() {
  const [state, setState] = usePersistentState("timesup-ai:state", null);
  const [myName, setMyName] = useProfileName();
  if (!myName) return <NicknamePrompt onReady={setMyName} subtitle="Pour afficher ton score." />;
  const dispatch = (msg) => setState((s) => soloReducer(s, msg));
  if (!state || state.mode !== "solo") {
    return (
      <Cardback>
        <p style={{ ...fontDisplay, fontSize: 24 }} className="text-center">Time's Up contre l'ordi</p>
        <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">
          18 cartes, 3 manches avec les mêmes cartes. L'ordi te donne un indice (phrase, puis un seul mot, puis des emojis) et tu as 30 secondes pour en deviner un maximum. Puis c'est son tour. Le plus de cartes gagne !
        </p>
        <button onClick={() => setState(initSoloGame({ A: myName }))} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">Commencer</button>
      </Cardback>
    );
  }
  return <SoloView state={state} dispatch={dispatch} />;
}

// ------------------------------------------------------------------ Salon privé
export function TeamView({ state, dispatch, mySeat, waitingMessage }) {
  const iDescribe = state.describer === mySeat;
  const card = CARDS[state.pile[0]];
  const left = useCountdown(state.turnId, state.phase === "turn", () => dispatch({ type: "endTurn", turnId: state.turnId }));
  const [clueDraft, setClueDraft] = useState("");
  const [flash, setFlash] = useState(null);
  const nm = (s) => state.names[s] || s;

  React.useEffect(() => { setClueDraft(""); }, [state.turnId, state.pile[0]]);
  React.useEffect(() => {
    if (state.lastFound) {
      setFlash(state.lastFound);
      const t = setTimeout(() => setFlash(null), 1400);
      return () => clearTimeout(t);
    }
  }, [state.lastFound?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (state.phase === "ready" && iDescribe) { try { navigator.vibrate?.(80); } catch { /* unsupported */ } }
  }, [state.phase, state.describer]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.phase === "over") return <FinalBoard seats={state.seats} scores={state.scores} names={state.names} mySeat={mySeat} onAgain={() => dispatch({ type: "newGame" })} />;

  const leak = clueDraft && state.phase === "turn" && iDescribe && card && clueLeaks(card, clueDraft);

  return (
    <Cardback>
      <style>{CSS}</style>
      {waitingMessage && <div style={{ background: PAPER_ALT }} className="rounded-lg p-2 text-center"><span style={fontBody} className="text-xs">{waitingMessage}</span></div>}
      <RoundBadge round={state.round} />
      <ScoreStrip seats={state.seats} scores={state.scores} names={Object.fromEntries(state.seats.map((s) => [s, nm(s)]))} mySeat={mySeat} highlight={state.describer} />

      {state.phase === "ready" && (
        <div className="flex flex-col gap-3 items-center text-center">
          <p style={{ ...fontBody }} className="text-sm"><b>{iDescribe ? "C'est à toi" : nm(state.describer)}</b> {iDescribe ? "de faire deviner" : "va faire deviner"} · {state.pile.length} carte{state.pile.length > 1 ? "s" : ""} restante{state.pile.length > 1 ? "s" : ""}</p>
          {iDescribe ? (
            <button onClick={() => dispatch({ type: "startTurn", seat: mySeat })} style={{ background: "linear-gradient(90deg,#2e7d32,#43a047)", color: "#fff", ...fontBody, animation: "tuBanner 1.1s infinite" }} className="w-full rounded-2xl py-4 text-lg font-bold active:scale-95 transition">▶ Je suis prêt·e ! ({TURN_SECONDS} s)</button>
          ) : (
            <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs">Prépare-toi : tu devras taper la réponse sur ton téléphone dès que le chrono démarre.</p>
          )}
        </div>
      )}

      {state.phase === "turn" && (
        <div className="flex flex-col gap-3 items-center">
          <div className="flex items-center gap-3 w-full">
            <TimerRing left={left} />
            <div className="flex-1 text-center">
              <span style={{ ...fontMono, fontSize: 9, color: "#8d7a52" }}>{state.pile.length} CARTE{state.pile.length > 1 ? "S" : ""} RESTANTE{state.pile.length > 1 ? "S" : ""}</span>
              {flash && <div style={{ ...fontBody, color: GREEN_OK, fontWeight: 700, animation: "tuFound 1.4s forwards" }}>✔ {nm(flash.seat)} a trouvé « {flash.name} » !</div>}
            </div>
          </div>

          {iDescribe ? (
            <>
              <div style={{ background: FELT, color: PAPER }} className="w-full rounded-2xl p-4 text-center">
                <span style={{ ...fontMono, fontSize: 9, color: GOLD }}>FAIS DEVINER</span>
                <div style={{ ...fontDisplay, fontSize: 34, lineHeight: 1.1 }}>{card.name}</div>
              </div>
              {state.round < 3 ? (
                <>
                  <input
                    value={clueDraft}
                    onChange={(e) => {
                      const v = state.round === 2 ? e.target.value.replace(/\s/g, "") : e.target.value;
                      setClueDraft(v);
                      if (!clueLeaks(card, v)) dispatch({ type: "clue", seat: mySeat, text: v });
                    }}
                    placeholder={state.round === 2 ? "Ton unique mot…" : "Écris ton indice (ou dis-le à voix haute)…"}
                    style={{ ...fontBody, border: `2px solid ${leak ? RED : FELT}`, background: "#fff" }}
                    className="w-full rounded-xl px-3 py-2.5 outline-none text-sm"
                  />
                  {leak && <span style={{ color: RED, ...fontBody }} className="text-xs">Tu ne peux pas écrire le nom de la carte !</span>}
                  <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">Écrit ou parlé, comme vous voulez : les autres tapent leur réponse.</span>
                </>
              ) : (
                <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">🎭 Mime la carte devant les autres, sans un mot !</span>
              )}
              <button onClick={() => dispatch({ type: "skip", seat: mySeat })} disabled={state.pile.length < 2} style={{ background: PAPER_LINE, color: INK, ...fontBody, opacity: state.pile.length < 2 ? 0.5 : 1 }} className="rounded-xl px-5 py-2 text-sm font-semibold flex items-center gap-1.5 active:scale-95 transition"><SkipForward size={14} /> Passer cette carte</button>
            </>
          ) : (
            <>
              <div style={{ background: PAPER_ALT }} className="w-full rounded-2xl p-3 text-center">
                <span style={{ ...fontMono, fontSize: 9, color: "#8d7a52" }}>{nm(state.describer).toUpperCase()} TE FAIT DEVINER</span>
                <div style={{ ...fontBody, fontWeight: 600, fontSize: 18, minHeight: 28 }}>
                  {state.round === 3 ? "🎭 Regarde le mime !" : state.clue || "…"}
                </div>
              </div>
              <GuessBox card={card} onGuess={(v) => dispatch({ type: "guess", seat: mySeat, text: v })} />
            </>
          )}
        </div>
      )}

      {state.phase === "roundEnd" && (
        <div className="flex flex-col items-center gap-3 text-center">
          <p style={{ ...fontDisplay, fontSize: 22 }}>Manche {state.round} terminée !</p>
          <button onClick={() => dispatch({ type: "nextRound" })} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
            {state.round >= 3 ? "Voir le résultat final" : `Manche ${state.round + 1} : ${ROUND_NAMES[state.round]}`}
          </button>
        </div>
      )}
    </Cardback>
  );
}

export function OnlineTimesUp({ onLeave }) {
  return (
    <GenericOnline
      id="timesup"
      icon={<Timer size={22} color={PAPER} />}
      title="Time's Up en salon privé"
      maxGuests={7}
      reducer={teamReducer}
      init={(seats, names) => initTeamGame(seats, names)}
      View={TeamView}
      onLeave={onLeave}
    />
  );
}
