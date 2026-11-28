import React, { useState, useMemo } from "react";
import { Plus, Trophy, Crown } from "lucide-react";
import { usePersistentState } from "../hooks/usePersistentState.js";
import Confetti from "./Confetti.jsx";
import { useToast } from "./Toast.jsx";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono } from "../theme.js";

/**
 * mode "winnerZero": pick the round winner (auto 0), type points for everyone else (Rami, Skyjo).
 * mode "winnerTakesPoints": pick the round winner, type points for everyone else — winner BANKS the sum (official Uno scoring).
 * mode "freeEntry": everyone types their own round score, can be negative (Skyjo).
 * scoreDirection "low" (default): lowest cumulative total wins. "high": highest total wins (Uno).
 */
export default function RoundTracker({ players, mode, threshold, thresholdLabel, doublingRule, rulesHint, storageKey, scoreDirection = "low" }) {
  const [rounds, setRounds] = usePersistentState(storageKey || `roundtracker:${mode}`, []);
  const [draft, setDraft] = useState(() => Object.fromEntries(players.map((p) => [p, ""])));
  const [winner, setWinner] = useState(players[0]);
  const [ender, setEnder] = useState(""); // for skyjo doubling rule
  const { showToast, ToastNode } = useToast();

  const totals = useMemo(() => {
    const t = Object.fromEntries(players.map((p) => [p, 0]));
    rounds.forEach((r) => players.forEach((p) => (t[p] += r.scores[p] ?? 0)));
    return t;
  }, [rounds, players]);

  const gameOver = threshold != null && Object.values(totals).some((v) => v >= threshold);
  const bestTotal = scoreDirection === "low" ? Math.min(...Object.values(totals)) : Math.max(...Object.values(totals));
  const leaderName = players.find((p) => totals[p] === bestTotal);
  const showWinnerPicker = mode === "winnerZero" || mode === "winnerTakesPoints";

  function addRound() {
    let scores = {};
    if (mode === "winnerZero") {
      players.forEach((p) => {
        scores[p] = p === winner ? 0 : Number(draft[p] || 0);
      });
    } else if (mode === "winnerTakesPoints") {
      let bank = 0;
      players.forEach((p) => {
        if (p === winner) return;
        const v = Number(draft[p] || 0);
        scores[p] = 0;
        bank += v;
      });
      scores[winner] = bank;
    } else {
      players.forEach((p) => {
        scores[p] = Number(draft[p] || 0);
      });
      if (doublingRule && ender && scores[ender] !== undefined) {
        const minRound = Math.min(...players.map((p) => scores[p]));
        if (scores[ender] !== minRound) scores[ender] = scores[ender] * 2;
      }
    }
    setRounds((prev) => [...prev, { scores }]);
    setDraft(Object.fromEntries(players.map((p) => [p, ""])));
    setEnder("");
    showToast(`Manche ${rounds.length + 1} enregistrée`);
  }

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-3xl rounded-2xl card-shadow p-4 flex flex-col gap-4">
      {ToastNode}
      {rulesHint && (
        <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs">
          {rulesHint}
        </p>
      )}

      {gameOver && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="rounded-xl p-3 flex items-center gap-2">
          <Confetti />
          <Trophy size={18} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">
            Partie terminée ({thresholdLabel}) — {leaderName} gagne avec {totals[leaderName]} points !
          </span>
        </div>
      )}

      {/* totals */}
      <div className="overflow-x-auto">
        <table className="w-full" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
          <thead>
            <tr>
              {players.map((p) => {
                const isLeader = totals[p] === bestTotal && players.length > 1;
                return (
                  <th key={p} style={{ background: FELT, color: PAPER, ...fontDisplay, fontSize: 15, minWidth: 90 }} className="px-2 py-2 text-center first:rounded-tl-lg last:rounded-tr-lg">
                    <div className="flex items-center justify-center gap-1">
                      {isLeader && <Crown size={12} color={GOLD} />}
                      <span className="truncate" style={{ maxWidth: 80, display: "inline-block" }}>{p}</span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <tr>
              {players.map((p) => (
                <td key={p} style={{ ...fontMono, fontSize: 20, fontWeight: 700, background: PAPER_ALT }} className="text-center py-2">
                  {totals[p]}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* round history */}
      {rounds.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
            <tbody>
              {rounds.map((r, i) => (
                <tr key={i} style={{ background: i % 2 === 0 ? PAPER : PAPER_ALT }}>
                  <td style={{ ...fontMono, color: "#9a9080", minWidth: 28 }} className="px-2 py-1">
                    #{i + 1}
                  </td>
                  {players.map((p) => (
                    <td key={p} style={fontMono} className="px-2 py-1 text-center">
                      {r.scores[p]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* new round entry */}
      <div style={{ borderTop: `2px dashed ${PAPER_LINE}` }} className="pt-3 flex flex-col gap-3">
        <p style={{ ...fontBody, fontWeight: 600 }} className="text-sm">
          Nouvelle manche
        </p>

        {showWinnerPicker && (
          <div className="flex flex-col gap-1">
            <span style={fontBody} className="text-xs opacity-70">
              {mode === "winnerZero" ? "Qui a gagné la manche ? (0 point)" : "Qui a gagné la manche ? (empoche les points)"}
            </span>
            <div className="flex flex-wrap gap-2">
              {players.map((p) => (
                <button
                  key={p}
                  onClick={() => setWinner(p)}
                  style={{
                    ...fontBody,
                    background: winner === p ? GREEN_OK : PAPER_LINE,
                    color: winner === p ? PAPER : INK,
                  }}
                  className="rounded-full px-3 py-1.5 text-sm font-medium"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {players.map((p) => {
            if (showWinnerPicker && p === winner) return null;
            return (
              <label key={p} className="flex flex-col gap-1">
                <span style={fontBody} className="text-xs opacity-70">
                  {p}
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={draft[p]}
                  onChange={(e) => setDraft((d) => ({ ...d, [p]: e.target.value }))}
                  placeholder="0"
                  style={{ ...fontMono, fontSize: 16, borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent" }}
                  className="w-16 text-center outline-none py-1"
                />
              </label>
            );
          })}
        </div>

        {doublingRule && mode === "freeEntry" && (
          <div className="flex flex-col gap-1">
            <span style={fontBody} className="text-xs opacity-70">
              Qui a fini le premier ce tour ? (score doublé s'il n'est pas le plus bas)
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setEnder("")}
                style={{ ...fontBody, background: ender === "" ? RED : PAPER_LINE, color: ender === "" ? PAPER : INK }}
                className="rounded-full px-3 py-1.5 text-sm font-medium"
              >
                Aucun
              </button>
              {players.map((p) => (
                <button
                  key={p}
                  onClick={() => setEnder(p)}
                  style={{ ...fontBody, background: ender === p ? RED : PAPER_LINE, color: ender === p ? PAPER : INK }}
                  className="rounded-full px-3 py-1.5 text-sm font-medium"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        <button onClick={addRound} style={{ background: RED, color: PAPER, ...fontBody }} className="self-start rounded-xl px-4 py-2 font-semibold flex items-center gap-2">
          <Plus size={16} /> Valider la manche
        </button>
      </div>
    </div>
  );
}
