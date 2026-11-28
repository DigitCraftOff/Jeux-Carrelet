import React, { useState, useMemo } from "react";
import { CircleDot, Trophy, RefreshCw } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import Confetti from "../components/Confetti.jsx";
import TwoPlayerOnlineShell from "../multiplayer/TwoPlayerOnlineShell.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { RULES } from "../rulesContent.js";
import { INK, PAPER, PAPER_ALT, PAPER_LINE, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono, GAME_ACCENTS } from "../theme.js";
import { isDark, initialBoard, legalMoves, applyMove, countPieces, initDamesState, damesReducer } from "./damesEngine.js";

const SIZE = 10;

function evaluate(board, aiColor) {
  const humanColor = aiColor === "ai" ? "human" : "ai";
  const menA = countPieces(board, aiColor, false) - countPieces(board, aiColor, true);
  const kingsA = countPieces(board, aiColor, true);
  const menH = countPieces(board, humanColor, false) - countPieces(board, humanColor, true);
  const kingsH = countPieces(board, humanColor, true);
  let score = (menA - menH) * 100 + (kingsA - kingsH) * 300;
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const p = board[r][c];
      if (!p || p.king) continue;
      const advancement = p.color === "ai" ? r : SIZE - 1 - r;
      score += (p.color === aiColor ? 1 : -1) * advancement;
    }
  return score;
}

function minimax(board, depth, alpha, beta, color, aiColor) {
  const moves = legalMoves(board, color);
  if (moves.length === 0) {
    return [null, color === aiColor ? -100000 : 100000];
  }
  if (depth === 0) return [null, evaluate(board, aiColor)];
  const maximizing = color === aiColor;
  const other = color === "human" ? "ai" : "human";
  let best = maximizing ? -Infinity : Infinity;
  let bestMove = moves[0];
  for (const move of moves) {
    const nb = applyMove(board, move);
    const [, val] = minimax(nb, depth - 1, alpha, beta, other, aiColor);
    if (maximizing) {
      if (val > best) {
        best = val;
        bestMove = move;
      }
      alpha = Math.max(alpha, best);
    } else {
      if (val < best) {
        best = val;
        bestMove = move;
      }
      beta = Math.min(beta, best);
    }
    if (alpha >= beta) break;
  }
  return [bestMove, best];
}

function Play() {
  const [board, setBoard] = useState(initialBoard);
  const [turn, setTurn] = useState("human");
  const [selected, setSelected] = useState(null);
  const [thinking, setThinking] = useState(false);
  const [tally, setTally] = usePersistentState("dames:tally", { win: 0, loss: 0 });

  const humanMoves = useMemo(() => legalMoves(board, "human"), [board]);
  const aiMoves = useMemo(() => legalMoves(board, "ai"), [board]);
  const mustCapture = humanMoves.length > 0 && humanMoves[0].captured.length > 0;
  const over = humanMoves.length === 0 || aiMoves.length === 0;
  const humanWon = over && aiMoves.length === 0;

  const movesFromSelected = selected ? humanMoves.filter((m) => m.from.r === selected.r && m.from.c === selected.c) : [];
  const selectableFrom = new Set(humanMoves.map((m) => `${m.from.r},${m.from.c}`));

  function play(move) {
    setBoard((b) => applyMove(b, move));
    setSelected(null);
    setTurn("ai");
  }

  function handleSquareClick(r, c) {
    if (turn !== "human" || over || thinking) return;
    const piece = board[r][c];
    if (piece && piece.color === "human" && selectableFrom.has(`${r},${c}`)) {
      setSelected({ r, c });
      return;
    }
    const move = movesFromSelected.find((m) => m.path[m.path.length - 1].r === r && m.path[m.path.length - 1].c === c);
    if (move) play(move);
  }

  React.useEffect(() => {
    if (turn !== "ai" || over) return;
    setThinking(true);
    const t = setTimeout(() => {
      const [move] = minimax(board, 3, -Infinity, Infinity, "ai", "ai");
      if (move) setBoard((b) => applyMove(b, move));
      setTurn("human");
      setThinking(false);
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);

  React.useEffect(() => {
    if (!over) return;
    setTally((t) => (humanWon ? { ...t, win: t.win + 1 } : { ...t, loss: t.loss + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  function restart() {
    setBoard(initialBoard());
    setTurn("human");
    setSelected(null);
  }

  const highlightSquares = new Set(movesFromSelected.map((m) => `${m.path[m.path.length - 1].r},${m.path[m.path.length - 1].c}`));

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-md rounded-2xl card-shadow p-4 flex flex-col items-center gap-3">
      <span style={fontMono} className="text-xs">✅ {tally.win} · ❌ {tally.loss}</span>

      {over && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="w-full rounded-xl p-3 flex items-center gap-2 justify-center">
          {humanWon && <Confetti count={24} />}
          <Trophy size={16} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">{humanWon ? "Tu as gagné !" : "L'IA gagne cette manche"}</span>
        </div>
      )}
      {!over && (
        <div style={{ background: turn === "human" ? GREEN_OK : PAPER_ALT, color: turn === "human" ? PAPER : "#8d7a52" }} className="w-full rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">
            {thinking ? "L'IA réfléchit…" : turn === "human" ? (mustCapture ? "Prise obligatoire ! Touche un pion en surbrillance" : "À toi de jouer") : "Tour de l'IA…"}
          </span>
        </div>
      )}

      <div style={{ background: "#5d4037", padding: 6, borderRadius: 8, width: "min(100%, 400px)", aspectRatio: "1", boxSizing: "content-box" }}>
        <div className="grid grid-cols-10" style={{ width: "100%", height: "100%" }}>
          {Array.from({ length: SIZE }).map((_, r) =>
            Array.from({ length: SIZE }).map((_, c) => {
              const dark = isDark(r, c);
              const piece = board[r][c];
              const key = `${r},${c}`;
              const isSelected = selected && selected.r === r && selected.c === c;
              const isSelectable = dark && piece && piece.color === "human" && selectableFrom.has(key);
              const isHighlighted = highlightSquares.has(key);
              return (
                <button
                  key={key}
                  onClick={() => dark && handleSquareClick(r, c)}
                  disabled={!dark}
                  style={{
                    width: "100%",
                    aspectRatio: "1",
                    background: !dark ? "#efe0c0" : isHighlighted ? "#c9a227" : isSelected ? "#8d6e63" : "#6d4c34",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "none",
                  }}
                >
                  {piece && (
                    <div
                      style={{
                        width: "72%",
                        height: "72%",
                        borderRadius: "50%",
                        background: piece.color === "human" ? "#faf5e6" : "#7a1f2b",
                        border: isSelectable ? `2px solid ${GOLD}` : "2px solid rgba(0,0,0,0.3)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {piece.king && <div style={{ width: 8, height: 8, borderRadius: "50%", background: GOLD }} />}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <button onClick={restart} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-5 py-2.5 text-sm font-semibold flex items-center gap-2">
        <RefreshCw size={14} /> Nouvelle partie
      </button>
    </div>
  );
}

function OnlineBoard({ state, dispatch, mySeat, opponentConnected }) {
  const myColor = mySeat === "A" ? "human" : "ai";
  const oppColor = mySeat === "A" ? "ai" : "human";
  const [selected, setSelected] = useState(null);

  const myMoves = useMemo(() => legalMoves(state.board, myColor), [state.board]);
  const oppMoves = useMemo(() => legalMoves(state.board, oppColor), [state.board]);
  const mustCapture = myMoves.length > 0 && myMoves[0].captured.length > 0;
  const over = myMoves.length === 0 || oppMoves.length === 0;
  const iWon = over && oppMoves.length === 0 && myMoves.length > 0;
  const myTurn = state.turn === mySeat;

  const movesFromSelected = selected ? myMoves.filter((m) => m.from.r === selected.r && m.from.c === selected.c) : [];
  const selectableFrom = new Set(myMoves.map((m) => `${m.from.r},${m.from.c}`));
  const highlightSquares = new Set(movesFromSelected.map((m) => `${m.path[m.path.length - 1].r},${m.path[m.path.length - 1].c}`));

  function handleSquareClick(r, c) {
    if (!myTurn || over) return;
    const piece = state.board[r][c];
    if (piece && piece.color === myColor && selectableFrom.has(`${r},${c}`)) {
      setSelected({ r, c });
      return;
    }
    const move = movesFromSelected.find((m) => m.path[m.path.length - 1].r === r && m.path[m.path.length - 1].c === c);
    if (move) {
      dispatch({ type: "move", seat: mySeat, from: move.from, path: move.path, captured: move.captured, becameKing: move.becameKing });
      setSelected(null);
    }
  }

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-md rounded-2xl card-shadow p-4 flex flex-col items-center gap-3">
      {!opponentConnected && !over && (
        <div style={{ background: PAPER_ALT }} className="w-full rounded-lg p-2 text-center">
          <span style={fontBody} className="text-xs">En attente de l'autre joueur…</span>
        </div>
      )}
      {over && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="w-full rounded-xl p-3 flex items-center gap-2 justify-center">
          {iWon && <Confetti count={24} />}
          <Trophy size={16} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">{iWon ? "Tu as gagné !" : "L'autre joueur gagne"}</span>
        </div>
      )}
      {!over && opponentConnected && (
        <div style={{ background: myTurn ? GREEN_OK : PAPER_ALT, color: myTurn ? PAPER : "#8d7a52" }} className="w-full rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">
            {myTurn ? (mustCapture ? "Prise obligatoire ! Touche un pion en surbrillance" : "À toi de jouer") : "Tour de l'autre joueur…"}
          </span>
        </div>
      )}

      <div style={{ background: "#5d4037", padding: 6, borderRadius: 8, width: "min(100%, 400px)", aspectRatio: "1", boxSizing: "content-box" }}>
        <div className="grid grid-cols-10" style={{ width: "100%", height: "100%" }}>
          {Array.from({ length: SIZE }).map((_, r) =>
            Array.from({ length: SIZE }).map((_, c) => {
              const dark = isDark(r, c);
              const piece = state.board[r][c];
              const key = `${r},${c}`;
              const isSelected = selected && selected.r === r && selected.c === c;
              const isSelectable = dark && piece && piece.color === myColor && selectableFrom.has(key);
              const isHighlighted = highlightSquares.has(key);
              return (
                <button
                  key={key}
                  onClick={() => dark && handleSquareClick(r, c)}
                  disabled={!dark}
                  style={{
                    width: "100%",
                    aspectRatio: "1",
                    background: !dark ? "#efe0c0" : isHighlighted ? "#c9a227" : isSelected ? "#8d6e63" : "#6d4c34",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "none",
                  }}
                >
                  {piece && (
                    <div
                      style={{
                        width: "72%",
                        height: "72%",
                        borderRadius: "50%",
                        background: piece.color === myColor ? "#faf5e6" : "#7a1f2b",
                        border: isSelectable ? `2px solid ${GOLD}` : "2px solid rgba(0,0,0,0.3)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {piece.king && <div style={{ width: 8, height: 8, borderRadius: "50%", background: GOLD }} />}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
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

export default function Dames({ onBack }) {
  const [mode, setMode] = usePersistentState("dames:mode", null);

  function fullReset() {
    localStorage.removeItem("dames-online:amHost");
    setMode(null);
  }

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.dames}
        rules={RULES.dames}
        title="Dames"
        icon={<CircleDot size={18} color={PAPER} />}
        onBack={onBack}
        showResetControls={mode !== null}
        singleAction
        onNewSetup={fullReset}
      />
      {mode === null && <ModePicker onPick={setMode} />}
      {mode === "ai" && <Play />}
      {mode === "online" && (
        <TwoPlayerOnlineShell storageKeyPrefix="dames-online" gameId="dames" initialState={initDamesState} reducer={damesReducer} renderGame={OnlineBoard} subtitle="Le premier joueur (créateur du salon) joue les pièces claires et commence." />
      )}
    </GameScreen>
  );
}
