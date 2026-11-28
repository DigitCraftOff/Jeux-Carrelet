import React, { useState, useEffect } from "react";
import { Grid3x3, Trophy, RefreshCw } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import Confetti from "../components/Confetti.jsx";
import TwoPlayerOnlineShell from "../multiplayer/TwoPlayerOnlineShell.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { RULES } from "../rulesContent.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono, GAME_ACCENTS } from "../theme.js";
import { initMorpionState, morpionReducer, winnerOf } from "./morpionEngine.js";

function minimax(board, isAiTurn, depth) {
  const w = winnerOf(board);
  if (w) {
    if (w.symbol === "O") return 10 - depth;
    if (w.symbol === "X") return depth - 10;
    return 0;
  }
  const empties = board.map((c, i) => (c ? -1 : i)).filter((i) => i !== -1);
  if (isAiTurn) {
    let best = -Infinity;
    for (const i of empties) {
      const next = [...board];
      next[i] = "O";
      best = Math.max(best, minimax(next, false, depth + 1));
    }
    return best;
  } else {
    let best = Infinity;
    for (const i of empties) {
      const next = [...board];
      next[i] = "X";
      best = Math.min(best, minimax(next, true, depth + 1));
    }
    return best;
  }
}

function bestAiMove(board) {
  const empties = board.map((c, i) => (c ? -1 : i)).filter((i) => i !== -1);
  let bestScore = -Infinity;
  let bestMove = empties[0];
  for (const i of empties) {
    const next = [...board];
    next[i] = "O";
    const score = minimax(next, false, 0);
    if (score > bestScore) {
      bestScore = score;
      bestMove = i;
    }
  }
  return bestMove;
}

function OnlineBoard({ state, dispatch, mySeat, opponentConnected }) {
  const w = winnerOf(state.board);
  const mySymbol = mySeat === "A" ? "X" : "O";
  const myTurn = state.turn === mySeat;

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-4 flex flex-col items-center gap-4">
      {!opponentConnected && !w && (
        <div style={{ background: PAPER_ALT }} className="w-full rounded-lg p-2 text-center">
          <span style={fontBody} className="text-xs">En attente de l'autre joueur…</span>
        </div>
      )}
      {w && w.symbol !== "draw" && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="w-full rounded-xl p-3 flex items-center gap-2 justify-center">
          {w.symbol === mySymbol && <Confetti count={24} />}
          <Trophy size={16} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">{w.symbol === mySymbol ? "Tu as gagné !" : "L'autre joueur gagne"}</span>
        </div>
      )}
      {w && w.symbol === "draw" && (
        <div style={{ background: PAPER_ALT }} className="w-full rounded-xl p-3 text-center">
          <span style={fontBody} className="text-sm font-semibold">Match nul !</span>
        </div>
      )}
      {!w && opponentConnected && (
        <div style={{ background: myTurn ? GREEN_OK : PAPER_ALT, color: myTurn ? PAPER : "#8d7a52" }} className="w-full rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">{myTurn ? `À toi de jouer (${mySymbol})` : "Tour de l'autre joueur…"}</span>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {state.board.map((c, i) => (
          <button
            key={i}
            onClick={() => myTurn && !c && !w && dispatch({ type: "play", seat: mySeat, index: i })}
            style={{
              width: 78,
              height: 78,
              background: w?.line.includes(i) ? GOLD : PAPER_ALT,
              color: c === "X" ? FELT : RED,
              ...fontDisplay,
              fontSize: 34,
              border: `2px solid ${PAPER_LINE}`,
            }}
            className="rounded-xl flex items-center justify-center active:scale-95 transition"
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

function ModePicker({ onPick }) {
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu jouer ?</p>
      <button onClick={() => onPick("ai")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🤖 Contre l'IA
      </button>
      <button onClick={() => onPick("online")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🌐 En ligne, à 2 (code de salon)
      </button>
    </div>
  );
}

function Play() {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [thinking, setThinking] = useState(false);
  const [tally, setTally] = usePersistentState("morpion:tally", { win: 0, loss: 0, draw: 0 });
  const w = winnerOf(board);

  useEffect(() => {
    if (w) return;
    const xCount = board.filter((c) => c === "X").length;
    const oCount = board.filter((c) => c === "O").length;
    if (xCount > oCount) {
      setThinking(true);
      const t = setTimeout(() => {
        setBoard((b) => {
          if (winnerOf(b)) return b;
          const move = bestAiMove(b);
          const next = [...b];
          next[move] = "O";
          return next;
        });
        setThinking(false);
      }, 350);
      return () => clearTimeout(t);
    }
  }, [board, w]);

  useEffect(() => {
    if (w && w.symbol !== "draw") {
      setTally((t) => (w.symbol === "X" ? { ...t, win: t.win + 1 } : { ...t, loss: t.loss + 1 }));
    } else if (w && w.symbol === "draw") {
      setTally((t) => ({ ...t, draw: t.draw + 1 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w?.symbol]);

  function play(i) {
    if (board[i] || w || thinking) return;
    const xCount = board.filter((c) => c === "X").length;
    const oCount = board.filter((c) => c === "O").length;
    if (xCount !== oCount) return; // not human's turn
    const next = [...board];
    next[i] = "X";
    setBoard(next);
  }

  function restart() {
    setBoard(Array(9).fill(null));
  }

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-4 flex flex-col items-center gap-4">
      <div className="flex gap-3">
        <span style={{ ...fontMono }} className="text-xs">✅ {tally.win} · ❌ {tally.loss} · 🤝 {tally.draw}</span>
      </div>

      {w && w.symbol !== "draw" && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="w-full rounded-xl p-3 flex items-center gap-2 justify-center">
          {w.symbol === "X" && <Confetti count={24} />}
          <Trophy size={16} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">{w.symbol === "X" ? "Tu as gagné !" : "L'IA gagne cette manche"}</span>
        </div>
      )}
      {w && w.symbol === "draw" && (
        <div style={{ background: PAPER_ALT }} className="w-full rounded-xl p-3 text-center">
          <span style={fontBody} className="text-sm font-semibold">Match nul !</span>
        </div>
      )}
      {!w && (
        <div style={{ background: thinking ? PAPER_ALT : GREEN_OK, color: thinking ? "#8d7a52" : PAPER }} className="w-full rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">{thinking ? "L'IA réfléchit…" : "À toi de jouer (X)"}</span>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {board.map((c, i) => (
          <button
            key={i}
            onClick={() => play(i)}
            style={{
              width: 78,
              height: 78,
              background: w?.line.includes(i) ? GOLD : PAPER_ALT,
              color: c === "X" ? FELT : RED,
              ...fontDisplay,
              fontSize: 34,
              border: `2px solid ${PAPER_LINE}`,
            }}
            className="rounded-xl flex items-center justify-center active:scale-95 transition"
          >
            {c}
          </button>
        ))}
      </div>

      <button onClick={restart} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-5 py-2.5 text-sm font-semibold flex items-center gap-2">
        <RefreshCw size={14} /> Nouvelle manche
      </button>
    </div>
  );
}

export default function Morpion({ onBack }) {
  const [mode, setMode] = usePersistentState("morpion:mode", null);

  function fullReset() {
    localStorage.removeItem("morpion-online:amHost");
    setMode(null);
  }

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.morpion}
        rules={RULES.morpion}
        title="Morpion"
        icon={<Grid3x3 size={18} color={PAPER} />}
        onBack={onBack}
        showResetControls={mode !== null}
        singleAction
        onNewSetup={fullReset}
      />
      {mode === null && <ModePicker onPick={setMode} />}
      {mode === "ai" && (
        <>
          <Play />
          <p style={{ ...fontBody, color: PAPER_LINE }} className="text-xs text-center mt-4 opacity-70 max-w-xs">
            L'IA joue parfaitement : impossible de la battre, seulement faire match nul si tu joues bien !
          </p>
        </>
      )}
      {mode === "online" && (
        <TwoPlayerOnlineShell storageKeyPrefix="morpion-online" gameId="morpion" initialState={initMorpionState} reducer={morpionReducer} renderGame={OnlineBoard} subtitle="Le premier joueur (créateur du salon) commence." />
      )}
    </GameScreen>
  );
}
