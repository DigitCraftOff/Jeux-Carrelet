import React, { useState, useMemo } from "react";
import { Dices, Crown } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import PlayerSetup from "../components/PlayerSetup.jsx";
import DiceRoller from "../components/DiceRoller.jsx";
import Die from "../components/Die.jsx";
import Confetti from "../components/Confetti.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { AiYams, OnlineYams } from "./YamsGame.jsx";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, fontDisplay, fontBody, fontMono, GAME_ACCENTS} from "../theme.js";
import { RULES } from "../rulesContent.js";

const UPPER = [
  { id: "un", label: "Un", pip: 1 },
  { id: "deux", label: "Deux", pip: 2 },
  { id: "trois", label: "Trois", pip: 3 },
  { id: "quatre", label: "Quatre", pip: 4 },
  { id: "cinq", label: "Cinq", pip: 5 },
  { id: "six", label: "Six", pip: 6 },
];

const LOWER = [
  { id: "brelan", label: "Brelan", type: "free" },
  { id: "carre", label: "Carré", type: "free" },
  { id: "full", label: "Full", type: "fixed", value: 25 },
  { id: "petite", label: "Petite suite", type: "fixed", value: 30 },
  { id: "grande", label: "Grande suite", type: "fixed", value: 40 },
  { id: "yams", label: "Yam's", type: "fixed", value: 50 },
  { id: "chance", label: "Chance", type: "free" },
];

function emptyScores() {
  const s = {};
  [...UPPER, ...LOWER].forEach((c) => (s[c.id] = null));
  return s;
}

const UPPER_VALUE = { un: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6 };

function computeSuggestions(dice) {
  if (!dice || dice.length !== 5) return null;
  const counts = {};
  dice.forEach((d) => (counts[d] = (counts[d] || 0) + 1));
  const sum = dice.reduce((a, b) => a + b, 0);
  const countValues = Object.values(counts);
  const hasN = (n) => countValues.some((c) => c >= n);
  const sug = {};
  Object.entries(UPPER_VALUE).forEach(([id, val]) => {
    sug[id] = (counts[val] || 0) * val;
  });
  sug.brelan = hasN(3) ? sum : 0;
  sug.carre = hasN(4) ? sum : 0;
  sug.yams = hasN(5) ? 50 : 0;
  const sortedCounts = countValues.slice().sort((a, b) => b - a);
  sug.full = Object.keys(counts).length === 2 && sortedCounts[0] === 3 && sortedCounts[1] === 2 ? 25 : 0;
  const distinct = Object.keys(counts).map(Number).sort((a, b) => a - b);
  function hasRun(arr, len) {
    let run = 1;
    for (let i = 1; i < arr.length; i++) {
      run = arr[i] === arr[i - 1] + 1 ? run + 1 : 1;
      if (run >= len) return true;
    }
    return false;
  }
  const grandeHit = distinct.length === 5 && hasRun(distinct, 5);
  sug.grande = grandeHit ? 40 : 0;
  sug.petite = !grandeHit && hasRun(distinct, 4) ? 30 : 0;
  sug.chance = sum;
  return sug;
}

function isPlayerComplete(player) {
  return [...UPPER, ...LOWER].every((c) => player.scores[c.id] !== null);
}

function ScoreTable({ players, updateScore, turn }) {
  const turnEnabled = !!turn?.enabled;
  const [showDice, setShowDice] = useState(true);
  const [currentDice, setCurrentDice] = useState(null);
  const [armed, setArmed] = useState(null); // { catId, value } | null — used only when turn mode is off (online)

  const suggestions = useMemo(() => computeSuggestions(currentDice?.values), [currentDice]);
  const SUGGESTABLE = [...UPPER, ...LOWER];
  const currentPlayer = turnEnabled ? players[turn.currentIndex] : null;

  function armOrFill(catId, value) {
    setArmed((a) => (a && a.catId === catId && a.value === value ? null : { catId, value }));
  }

  function tryFillArmed(playerId, catId, currentVal) {
    if (!armed || armed.catId !== catId || currentVal !== null) return false;
    updateScore(playerId, catId, armed.value);
    setArmed(null);
    return true;
  }

  const totals = useMemo(() => {
    const map = {};
    players.forEach((p) => {
      const upperSum = UPPER.reduce((s, c) => s + (p.scores[c.id] ?? 0), 0);
      const bonus = upperSum >= 63 ? 35 : 0;
      const lowerSum = LOWER.reduce((s, c) => s + (p.scores[c.id] ?? 0), 0);
      map[p.id] = { upperSum, bonus, lowerSum, total: upperSum + bonus + lowerSum };
    });
    return map;
  }, [players]);

  const maxTotal = Math.max(...Object.values(totals).map((t) => t.total), 0);
  const gameOver = players.length > 0 && players.every(isPlayerComplete);
  const winner = gameOver ? players.reduce((w, p) => (totals[p.id].total > totals[w.id].total ? p : w), players[0]) : null;

  return (
    <div className="w-full max-w-4xl flex flex-col gap-4">
      {gameOver && winner && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="w-full rounded-xl p-4 flex items-center gap-2 justify-center">
          <Confetti count={24} />
          <Crown size={20} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">
            Partie terminée — {winner.name} gagne avec {totals[winner.id].total} points !
          </span>
        </div>
      )}

      {!gameOver && turnEnabled && currentPlayer && (
        <div style={{ background: FELT, color: PAPER }} className="w-full rounded-xl p-3 flex items-center justify-center gap-2">
          <Dices size={16} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">
            Au tour de {currentPlayer.name}
          </span>
        </div>
      )}

      {!gameOver && (
        <button
          onClick={() => setShowDice((s) => !s)}
          style={{ background: PAPER, color: INK, ...fontBody }}
          className="self-center rounded-full px-4 py-2 text-sm font-semibold"
        >
          {showDice ? "Masquer les dés" : "🎲 Afficher le lanceur de dés"}
        </button>
      )}
      {!gameOver && showDice && <DiceRoller key={turnEnabled ? turn.turnKey : "shared"} onChange={setCurrentDice} />}

      {!gameOver && currentDice && currentDice.rollsUsed > 0 && suggestions && (
        <div style={{ background: PAPER, color: INK }} className="w-full rounded-xl card-shadow p-3 flex flex-col gap-2 items-center">
          <span style={fontBody} className="text-xs text-center">
            {turnEnabled ? `Score possible pour chaque case, pour ${currentPlayer?.name ?? "ce joueur"} — touche celle que tu veux prendre` : "Résultats possibles pour ce lancer — touche-en un, puis touche la case du bon joueur"}
          </span>
          <div className="flex flex-wrap gap-2 justify-center">
            {SUGGESTABLE.map((cat) => {
              const val = suggestions[cat.id];
              const alreadyFilled = turnEnabled && currentPlayer && currentPlayer.scores[cat.id] !== null;
              if (turnEnabled) {
                return (
                  <button
                    key={cat.id}
                    onClick={() => !alreadyFilled && turn.onChoose(cat.id, val)}
                    disabled={alreadyFilled}
                    style={{
                      background: alreadyFilled ? PAPER_LINE : val > 0 ? "#2e7d32" : PAPER_ALT,
                      color: alreadyFilled ? "#9a9080" : val > 0 ? PAPER : INK,
                      border: `1.5px solid ${alreadyFilled ? PAPER_LINE : val > 0 ? "#2e7d32" : PAPER_LINE}`,
                      opacity: alreadyFilled ? 0.5 : 1,
                      ...fontBody,
                    }}
                    className="rounded-full px-3 py-1.5 text-xs font-semibold active:scale-95 transition"
                  >
                    {cat.label} → {val}
                  </button>
                );
              }
              const isArmed = armed && armed.catId === cat.id && armed.value === val;
              return (
                <button
                  key={cat.id}
                  onClick={() => armOrFill(cat.id, val)}
                  style={{ background: isArmed ? GOLD : PAPER_ALT, color: INK, border: `1.5px solid ${isArmed ? GOLD : PAPER_LINE}`, ...fontBody }}
                  className="rounded-full px-3 py-1.5 text-xs font-semibold active:scale-95 transition"
                >
                  {cat.label} → {val}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ background: PAPER, color: INK }} className="w-full rounded-2xl card-shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" style={{ minWidth: 360 + players.length * 110, borderCollapse: "separate", borderSpacing: 0 }}>
            <thead>
              <tr>
                <th style={{ background: FELT, color: PAPER, ...fontDisplay, fontSize: 16, borderRight: `2px solid ${PAPER_LINE}`, minWidth: 130, width: 130 }} className="sticky left-0 z-10 text-left px-3 py-2">
                  Catégorie
                </th>
                {players.map((p, idx) => {
                  const isLeader = totals[p.id]?.total === maxTotal && maxTotal > 0 && players.length > 1;
                  const isTurn = turnEnabled && idx === turn.currentIndex && !gameOver;
                  return (
                    <th key={p.id} style={{ background: isTurn ? GOLD : FELT, color: isTurn ? INK : PAPER, ...fontDisplay, fontSize: 16, minWidth: 100, width: 100 }} className="px-2 py-2 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {isLeader && <Crown size={13} color={isTurn ? INK : GOLD} />}
                        <span className="truncate" style={{ maxWidth: 84, display: "inline-block" }}>{p.name}</span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {UPPER.map((cat, idx) => (
                <tr key={cat.id} style={{ background: idx % 2 === 0 ? PAPER : PAPER_ALT }}>
                  <td style={{ borderRight: `2px solid ${PAPER_LINE}`, background: idx % 2 === 0 ? PAPER : PAPER_ALT, minWidth: 130, width: 130 }} className="sticky left-0 z-10 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Die n={cat.pip} size={20} />
                      <span style={fontBody} className="text-sm">{cat.label}</span>
                    </div>
                  </td>
                  {players.map((p) => {
                    const val = p.scores[cat.id];
                    const canFillArmed = !turnEnabled && armed && armed.catId === cat.id && val === null;
                    return (
                      <td key={p.id} className="text-center px-2 py-1 border-b" style={{ borderColor: PAPER_LINE }}>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={val ?? ""}
                          onFocus={(e) => {
                            if (!turnEnabled && tryFillArmed(p.id, cat.id, val)) e.target.blur();
                          }}
                          onChange={(e) => updateScore(p.id, cat.id, e.target.value === "" ? null : Math.max(0, Number(e.target.value)))}
                          placeholder="—"
                          style={{ ...fontMono, background: canFillArmed ? "#fff2c2" : "transparent", color: INK, fontSize: 16, width: "100%", maxWidth: 56, boxShadow: canFillArmed ? `0 0 0 2px ${GOLD} inset` : "none" }}
                          className="text-center outline-none rounded py-1"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}

              <tr style={{ background: "#eee3c2" }}>
                <td style={{ borderRight: `2px solid ${PAPER_LINE}`, background: "#eee3c2", ...fontBody, fontWeight: 600, minWidth: 130, width: 130 }} className="sticky left-0 z-10 px-3 py-1.5 text-xs">
                  Sous-total
                </td>
                {players.map((p) => (
                  <td key={p.id} style={fontMono} className="text-center text-sm py-1.5">{totals[p.id]?.upperSum ?? 0}</td>
                ))}
              </tr>
              <tr style={{ background: "#eee3c2" }}>
                <td style={{ borderRight: `2px solid ${PAPER_LINE}`, background: "#eee3c2", ...fontBody, minWidth: 130, width: 130 }} className="sticky left-0 z-10 px-3 py-1.5 text-xs">
                  Bonus (63+ ⇒ 35)
                </td>
                {players.map((p) => {
                  const t = totals[p.id];
                  const reached = t?.bonus > 0;
                  return (
                    <td key={p.id} style={{ ...fontMono, color: reached ? "#2e7d32" : INK }} className="text-center text-sm py-1.5">
                      {reached ? "+35" : `${t?.upperSum ?? 0}/63`}
                    </td>
                  );
                })}
              </tr>

              {LOWER.map((cat, idx) => (
                <tr key={cat.id} style={{ background: idx % 2 === 0 ? PAPER : PAPER_ALT }}>
                  <td style={{ borderRight: `2px solid ${PAPER_LINE}`, background: idx % 2 === 0 ? PAPER : PAPER_ALT, minWidth: 130, width: 130 }} className="sticky left-0 z-10 px-3 py-2">
                    <span style={fontBody} className="text-sm">{cat.label}</span>
                    {cat.type === "fixed" && <span style={{ ...fontMono, color: "#9a9080" }} className="text-xs ml-1">({cat.value})</span>}
                  </td>
                  {players.map((p) => {
                    const val = p.scores[cat.id];
                    const canFillArmed = !turnEnabled && armed && armed.catId === cat.id && val === null;
                    if (cat.type === "fixed") {
                      return (
                        <td key={p.id} className="text-center px-2 py-1 border-b" style={{ borderColor: PAPER_LINE }}>
                          <button
                            onClick={() => {
                              if (!turnEnabled && tryFillArmed(p.id, cat.id, val)) return;
                              if (turnEnabled) return; // in turn mode, use the suggestion grid instead
                              const next = val === null || val === undefined ? cat.value : val === cat.value ? 0 : null;
                              updateScore(p.id, cat.id, next);
                            }}
                            style={{
                              ...fontMono,
                              background: val === cat.value ? "#2e7d32" : val === 0 ? "#c0392b" : canFillArmed ? "#fff2c2" : PAPER_LINE,
                              color: val === cat.value || val === 0 ? PAPER : INK,
                              boxShadow: canFillArmed ? `0 0 0 2px ${GOLD} inset` : "none",
                            }}
                            className="w-14 rounded-lg py-1 text-sm font-bold"
                          >
                            {val === cat.value ? cat.value : val === 0 ? "0" : "—"}
                          </button>
                        </td>
                      );
                    }
                    return (
                      <td key={p.id} className="text-center px-2 py-1 border-b" style={{ borderColor: PAPER_LINE }}>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={val ?? ""}
                          onFocus={(e) => {
                            if (!turnEnabled && tryFillArmed(p.id, cat.id, val)) e.target.blur();
                          }}
                          onChange={(e) => updateScore(p.id, cat.id, e.target.value === "" ? null : Math.max(0, Number(e.target.value)))}
                          placeholder="—"
                          style={{ ...fontMono, background: canFillArmed ? "#fff2c2" : "transparent", color: INK, fontSize: 16, width: "100%", maxWidth: 56, boxShadow: canFillArmed ? `0 0 0 2px ${GOLD} inset` : "none" }}
                          className="text-center outline-none rounded py-1"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}

              <tr style={{ background: FELT }}>
                <td style={{ borderRight: `2px solid ${PAPER_LINE}`, background: FELT, color: PAPER, ...fontDisplay, fontSize: 16, minWidth: 130, width: 130 }} className="sticky left-0 z-10 px-3 py-2">
                  Total
                </td>
                {players.map((p) => (
                  <td key={p.id} style={{ ...fontMono, color: GOLD, fontWeight: 700 }} className="text-center text-lg py-2">{totals[p.id]?.total ?? 0}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <p style={{ color: PAPER_LINE, ...fontBody }} className="text-xs opacity-70 text-center max-w-md self-center">
        {turnEnabled ? "Tu peux aussi corriger une case à la main directement dans le tableau si besoin." : "Cases fixes (Full, suites, Yam's) : touche pour passer de vide → valeur → barré (0)."}
      </p>
    </div>
  );
}

function LocalPlay({ players: names }) {
  const [players, setPlayers] = usePersistentState("yams:playerScores", () =>
    names.map((n, i) => ({ id: `p${i}`, name: n, scores: emptyScores() }))
  );
  const [turnIndex, setTurnIndex] = usePersistentState("yams:turnIndex", 0);
  const [turnKey, setTurnKey] = usePersistentState("yams:turnKey", 0);

  function updateScore(playerId, catId, value) {
    setPlayers((prev) => prev.map((p) => (p.id === playerId ? { ...p, scores: { ...p.scores, [catId]: value } } : p)));
  }

  function chooseCategory(catId, value) {
    const player = players[turnIndex];
    if (!player || player.scores[catId] !== null) return;
    updateScore(player.id, catId, value);
    let next = (turnIndex + 1) % players.length;
    let guard = 0;
    const wouldBeComplete = (idx) => (idx === turnIndex ? { ...player.scores, [catId]: value } : players[idx].scores);
    while (guard < players.length && Object.values(wouldBeComplete(next)).every((v) => v !== null)) {
      next = (next + 1) % players.length;
      guard++;
    }
    setTurnIndex(next);
    setTurnKey((k) => k + 1);
  }

  return (
    <ScoreTable
      players={players}
      updateScore={updateScore}
      turn={{ enabled: true, currentIndex: Math.min(turnIndex, players.length - 1), turnKey, onChoose: chooseCategory }}
    />
  );
}

function ModePicker({ onPick }) {
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu jouer ?</p>
      <button onClick={() => onPick("ai")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🤖 Contre l'ordi (2 à 4 joueurs)
      </button>
      <button onClick={() => onPick("online")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🔒 En salon privé (2 à 6 joueurs)
      </button>
      <button onClick={() => onPick("local")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        📱 Fiche de score (avec de vrais dés)
      </button>
    </div>
  );
}

export default function Yams({ onBack }) {
  const [mode, setMode] = usePersistentState("yams:mode:v2", null); // null | 'ai' | 'online' | 'local'
  const [stage, setStage] = usePersistentState("yams:stage", "setup");
  const [players, setPlayers] = usePersistentState("yams:players", []);

  const effectiveStage = mode === "local" && players.length === 0 && stage !== "setup" ? "setup" : stage;
  const [resetKey, setResetKey] = usePersistentState("yams:resetKey", 0);

  function backToModePicker() {
    setMode(null);
    setStage("setup");
    setPlayers([]);
    localStorage.removeItem("yams:playerScores");
    localStorage.removeItem("yams:turnIndex");
    localStorage.removeItem("yams:turnKey");
    localStorage.removeItem("yams-ai:count");
    localStorage.removeItem("yams-ai:state");
  }

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.yams}
        rules={RULES.yams}
        title="Yam's"
        icon={<Dices size={22} color={PAPER} />}
        onBack={onBack}
        showResetControls={mode !== null && !(mode === "local" && effectiveStage === "setup")}
        singleAction={mode !== "local"}
        onClearScores={() => {
          localStorage.removeItem("yams:playerScores");
          localStorage.removeItem("yams:turnIndex");
          localStorage.removeItem("yams:turnKey");
          setResetKey((k) => k + 1);
        }}
        onNewSetup={backToModePicker}
      />
      {mode === null && <ModePicker onPick={setMode} />}
      {mode === "ai" && <AiYams />}
      {mode === "online" && <OnlineYams onLeave={() => setMode(null)} />}

      {mode === "local" && effectiveStage === "setup" && (
        <PlayerSetup
          title="Combien de joueurs ?"
          min={1}
          max={8}
          defaultCount={2}
          startLabel="Commencer la partie"
          onReady={(names) => {
            setPlayers(names);
            setStage("play");
          }}
        />
      )}
      {mode === "local" && effectiveStage === "play" && <LocalPlay key={resetKey} players={players} />}
    </GameScreen>
  );
}
