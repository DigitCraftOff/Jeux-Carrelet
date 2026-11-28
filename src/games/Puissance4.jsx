import React, { useState, useEffect, useMemo } from "react";
import { Circle, Trophy, RefreshCw } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import Confetti from "../components/Confetti.jsx";
import TwoPlayerOnlineShell from "../multiplayer/TwoPlayerOnlineShell.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { RULES } from "../rulesContent.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono, GAME_ACCENTS } from "../theme.js";
import { initPuissance4State, puissance4Reducer } from "./puissance4Engine.js";

const ROWS = 6;
const COLS = 7;
const HUMAN = "R";
const AI = "Y";
const COL_ORDER = [3, 2, 4, 1, 5, 0, 6];

function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function validCols(board) {
  return Array.from({ length: COLS }, (_, c) => c).filter((c) => board[0][c] === null);
}

function dropPiece(board, col, symbol) {
  const next = board.map((row) => [...row]);
  for (let r = ROWS - 1; r >= 0; r--) {
    if (!next[r][col]) {
      next[r][col] = symbol;
      return { board: next, row: r };
    }
  }
  return { board: next, row: -1 };
}

function getAllWindows(board) {
  const windows = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) windows.push([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]]);
  }
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) windows.push([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]]);
  }
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) windows.push([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]]);
  }
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) windows.push([board[r][c], board[r - 1][c + 1], board[r - 2][c + 2], board[r - 3][c + 3]]);
  }
  return windows;
}

function checkWin(board, symbol) {
  for (const w of getAllWindows(board)) {
    if (w.every((cell) => cell === symbol)) return true;
  }
  return false;
}

function winningCells(board, symbol) {
  const check = (cells, coords) => cells.every((c) => c === symbol) ? coords : null;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c <= COLS - 4; c++) {
      const res = check([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]], [[r, c], [r, c + 1], [r, c + 2], [r, c + 3]]);
      if (res) return res;
    }
  for (let c = 0; c < COLS; c++)
    for (let r = 0; r <= ROWS - 4; r++) {
      const res = check([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]], [[r, c], [r + 1, c], [r + 2, c], [r + 3, c]]);
      if (res) return res;
    }
  for (let r = 0; r <= ROWS - 4; r++)
    for (let c = 0; c <= COLS - 4; c++) {
      const res = check([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]], [[r, c], [r + 1, c + 1], [r + 2, c + 2], [r + 3, c + 3]]);
      if (res) return res;
    }
  for (let r = 3; r < ROWS; r++)
    for (let c = 0; c <= COLS - 4; c++) {
      const res = check([board[r][c], board[r - 1][c + 1], board[r - 2][c + 2], board[r - 3][c + 3]], [[r, c], [r - 1, c + 1], [r - 2, c + 2], [r - 3, c + 3]]);
      if (res) return res;
    }
  return null;
}

function evalWindow(w, symbol, opp) {
  const own = w.filter((c) => c === symbol).length;
  const oppCount = w.filter((c) => c === opp).length;
  const empty = w.filter((c) => c === null).length;
  if (own === 4) return 100000;
  if (own === 3 && empty === 1) return 100;
  if (own === 2 && empty === 2) return 10;
  if (oppCount === 3 && empty === 1) return -120;
  return 0;
}

function scorePosition(board, symbol) {
  const opp = symbol === AI ? HUMAN : AI;
  let score = 0;
  for (let r = 0; r < ROWS; r++) if (board[r][3] === symbol) score += 3;
  for (const w of getAllWindows(board)) score += evalWindow(w, symbol, opp);
  return score;
}

function minimax(board, depth, alpha, beta, maximizing) {
  const validMoves = validCols(board);
  const humanWin = checkWin(board, HUMAN);
  const aiWin = checkWin(board, AI);
  if (aiWin) return [null, 10000000 + depth];
  if (humanWin) return [null, -10000000 - depth];
  if (validMoves.length === 0) return [null, 0];
  if (depth === 0) return [null, scorePosition(board, AI)];

  const orderedMoves = COL_ORDER.filter((c) => validMoves.includes(c));

  if (maximizing) {
    let best = -Infinity;
    let bestCol = orderedMoves[0];
    for (const col of orderedMoves) {
      const { board: next } = dropPiece(board, col, AI);
      const [, score] = minimax(next, depth - 1, alpha, beta, false);
      if (score > best) {
        best = score;
        bestCol = col;
      }
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return [bestCol, best];
  } else {
    let best = Infinity;
    let bestCol = orderedMoves[0];
    for (const col of orderedMoves) {
      const { board: next } = dropPiece(board, col, HUMAN);
      const [, score] = minimax(next, depth - 1, alpha, beta, true);
      if (score < best) {
        best = score;
        bestCol = col;
      }
      beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    return [bestCol, best];
  }
}

function Play() {
  const [board, setBoard] = useState(emptyBoard);
  const [thinking, setThinking] = useState(false);
  const [tally, setTally] = usePersistentState("puissance4:tally", { win: 0, loss: 0, draw: 0 });

  const humanWin = checkWin(board, HUMAN);
  const aiWin = checkWin(board, AI);
  const full = validCols(board).length === 0;
  const over = humanWin || aiWin || full;
  const winLine = useMemo(() => (humanWin ? winningCells(board, HUMAN) : aiWin ? winningCells(board, AI) : null), [board, humanWin, aiWin]);

  useEffect(() => {
    if (over) return;
    const reds = board.flat().filter((c) => c === HUMAN).length;
    const yellows = board.flat().filter((c) => c === AI).length;
    if (reds > yellows) {
      setThinking(true);
      const t = setTimeout(() => {
        setBoard((b) => {
          if (checkWin(b, HUMAN) || checkWin(b, AI)) return b;
          const [col] = minimax(b, 5, -Infinity, Infinity, true);
          if (col === null) return b;
          return dropPiece(b, col, AI).board;
        });
        setThinking(false);
      }, 300);
      return () => clearTimeout(t);
    }
  }, [board, over]);

  useEffect(() => {
    if (humanWin) setTally((t) => ({ ...t, win: t.win + 1 }));
    else if (aiWin) setTally((t) => ({ ...t, loss: t.loss + 1 }));
    else if (full) setTally((t) => ({ ...t, draw: t.draw + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [humanWin, aiWin, full]);

  function play(col) {
    if (over || thinking) return;
    const reds = board.flat().filter((c) => c === HUMAN).length;
    const yellows = board.flat().filter((c) => c === AI).length;
    if (reds !== yellows) return;
    if (!validCols(board).includes(col)) return;
    setBoard((b) => dropPiece(b, col, HUMAN).board);
  }

  function restart() {
    setBoard(emptyBoard());
  }

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-md rounded-2xl card-shadow p-4 flex flex-col items-center gap-3">
      <span style={fontMono} className="text-xs">✅ {tally.win} · ❌ {tally.loss} · 🤝 {tally.draw}</span>

      {over && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="w-full rounded-xl p-3 flex items-center gap-2 justify-center">
          {humanWin && <Confetti count={24} />}
          {!full && <Trophy size={16} color={GOLD} />}
          <span style={fontBody} className="text-sm font-semibold">
            {humanWin ? "Tu as gagné !" : aiWin ? "L'IA gagne cette manche" : "Match nul !"}
          </span>
        </div>
      )}
      {!over && (
        <div style={{ background: thinking ? PAPER_ALT : GREEN_OK, color: thinking ? "#8d7a52" : PAPER }} className="w-full rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">{thinking ? "L'IA réfléchit…" : "À toi de jouer (rouge)"}</span>
        </div>
      )}

      <div style={{ background: FELT }} className="p-2 rounded-xl">
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
          {Array.from({ length: COLS }).map((_, c) => (
            <button key={c} onClick={() => play(c)} disabled={over || thinking} className="flex flex-col items-center gap-1 active:scale-95 transition" style={{ opacity: !validCols(board).includes(c) ? 0.5 : 1 }}>
              {board.map((row, r) => {
                const isWin = winLine?.some(([wr, wc]) => wr === r && wc === c);
                const val = row[c];
                return (
                  <div
                    key={r}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      background: val === HUMAN ? RED : val === AI ? GOLD : PAPER_ALT,
                      border: isWin ? `3px solid ${PAPER}` : "none",
                    }}
                  />
                );
              })}
            </button>
          ))}
        </div>
      </div>

      <button onClick={restart} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-5 py-2.5 text-sm font-semibold flex items-center gap-2">
        <RefreshCw size={14} /> Nouvelle manche
      </button>
    </div>
  );
}

function OnlineBoard({ state, dispatch, mySeat, opponentConnected }) {
  const mySymbol = mySeat === "A" ? "R" : "Y";
  const oppSymbol = mySeat === "A" ? "Y" : "R";
  const iWon = checkWin(state.board, mySymbol);
  const oppWon = checkWin(state.board, oppSymbol);
  const draw = !iWon && !oppWon && validCols(state.board).length === 0;
  const over = iWon || oppWon || draw;
  const myTurn = state.turn === mySeat;
  const winCells = iWon ? winningCells(state.board, mySymbol) : oppWon ? winningCells(state.board, oppSymbol) : null;
  const winSet = winCells ? new Set(winCells.map(([r, c]) => `${r},${c}`)) : new Set();

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-md rounded-2xl card-shadow p-4 flex flex-col items-center gap-4">
      {!opponentConnected && !over && (
        <div style={{ background: PAPER_ALT }} className="w-full rounded-lg p-2 text-center">
          <span style={fontBody} className="text-xs">En attente de l'autre joueur…</span>
        </div>
      )}
      {over && !draw && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="w-full rounded-xl p-3 flex items-center gap-2 justify-center">
          {iWon && <Confetti count={24} />}
          <Trophy size={16} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">{iWon ? "Tu as gagné !" : "L'autre joueur gagne"}</span>
        </div>
      )}
      {draw && (
        <div style={{ background: PAPER_ALT }} className="w-full rounded-xl p-3 text-center">
          <span style={fontBody} className="text-sm font-semibold">Match nul !</span>
        </div>
      )}
      {!over && opponentConnected && (
        <div style={{ background: myTurn ? GREEN_OK : PAPER_ALT, color: myTurn ? PAPER : "#8d7a52" }} className="w-full rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">
            {myTurn ? `À toi de jouer (${mySymbol === "R" ? "rouge" : "jaune"})` : "Tour de l'autre joueur…"}
          </span>
        </div>
      )}

      <div style={{ background: FELT, padding: 8, borderRadius: 12 }}>
        {state.board.map((row, r) => (
          <div key={r} className="flex gap-1.5">
            {row.map((cell, c) => (
              <button
                key={c}
                onClick={() => myTurn && !over && dispatch({ type: "play", seat: mySeat, col: c })}
                disabled={!myTurn || over || state.board[0][c] !== null}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  margin: 2,
                  background: cell === "R" ? "#e53935" : cell === "Y" ? "#fdd835" : PAPER,
                  border: winSet.has(`${r},${c}`) ? `3px solid ${GOLD}` : "2px solid transparent",
                }}
              />
            ))}
          </div>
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

export default function Puissance4({ onBack }) {
  const [mode, setMode] = usePersistentState("puissance4:mode", null);

  function fullReset() {
    localStorage.removeItem("puissance4-online:amHost");
    setMode(null);
  }

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.puissance4}
        rules={RULES.puissance4}
        title="Puissance 4"
        icon={<Circle size={18} color={PAPER} />}
        onBack={onBack}
        showResetControls={mode !== null}
        singleAction
        onNewSetup={fullReset}
      />
      {mode === null && <ModePicker onPick={setMode} />}
      {mode === "ai" && <Play />}
      {mode === "online" && (
        <TwoPlayerOnlineShell storageKeyPrefix="puissance4-online" gameId="puissance4" initialState={initPuissance4State} reducer={puissance4Reducer} renderGame={OnlineBoard} subtitle="Le premier joueur (créateur du salon) joue les rouges et commence." />
      )}
    </GameScreen>
  );
}
