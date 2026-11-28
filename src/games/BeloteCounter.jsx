import React, { useState, useMemo } from "react";
import { Heart, Plus, Trophy, ArrowRight, Users } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import Confetti from "../components/Confetti.jsx";
import { useToast } from "../components/Toast.jsx";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, fontDisplay, fontBody, fontMono, GAME_ACCENTS} from "../theme.js";
import { RULES } from "../rulesContent.js";

const TARGETS = [501, 1000, 2000];

function Setup({ onReady }) {
  const [teamA, setTeamA] = useState("");
  const [teamB, setTeamB] = useState("");
  const [target, setTarget] = useState(501);

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl p-6 card-shadow flex flex-col gap-4">
      <div className="flex flex-col items-center gap-2">
        <Users size={28} color={FELT} />
        <p style={{ ...fontDisplay, fontSize: 26, textAlign: "center" }}>Les 2 équipes</p>
      </div>
      <input
        value={teamA}
        onChange={(e) => setTeamA(e.target.value)}
        placeholder="Équipe 1 (ex: Nous)"
        style={{ ...fontBody, borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent", fontSize: 16 }}
        className="py-1.5 outline-none"
      />
      <input
        value={teamB}
        onChange={(e) => setTeamB(e.target.value)}
        placeholder="Équipe 2 (ex: Eux)"
        style={{ ...fontBody, borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent", fontSize: 16 }}
        className="py-1.5 outline-none"
      />
      <div className="flex flex-col gap-1">
        <span style={fontBody} className="text-xs opacity-70">Objectif de points</span>
        <div className="flex gap-2">
          {TARGETS.map((t) => (
            <button
              key={t}
              onClick={() => setTarget(t)}
              style={{ background: target === t ? FELT : PAPER_LINE, color: target === t ? PAPER : INK, ...fontMono }}
              className="rounded-lg px-3 py-1.5 text-sm flex-1"
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <button
        onClick={() => onReady(teamA.trim() || "Équipe 1", teamB.trim() || "Équipe 2", target)}
        style={{ background: RED, color: PAPER, ...fontBody }}
        className="w-full rounded-xl py-3 font-semibold flex items-center justify-center gap-2 mt-1"
      >
        Commencer la partie <ArrowRight size={18} />
      </button>
    </div>
  );
}

function Play({ teamA, teamB, target }) {
  const [rounds, setRounds] = usePersistentState("belote:rounds", []);
  const [pointsA, setPointsA] = useState("");
  const [capotTeam, setCapotTeam] = useState("none");
  const [beloteTeam, setBeloteTeam] = useState("none");
  const { showToast, ToastNode } = useToast();

  const totals = useMemo(() => {
    let a = 0, b = 0;
    rounds.forEach((r) => {
      a += r.a;
      b += r.b;
    });
    return { a, b };
  }, [rounds]);

  const gameOver = totals.a >= target || totals.b >= target;
  const winnerName = totals.a > totals.b ? teamA : teamB;

  function addRound() {
    let a, b;
    if (capotTeam === "A") {
      a = 250;
      b = 0;
    } else if (capotTeam === "B") {
      a = 0;
      b = 250;
    } else {
      const pa = Math.max(0, Math.min(162, Number(pointsA || 0)));
      a = pa;
      b = 162 - pa;
    }
    if (beloteTeam === "A") a += 20;
    if (beloteTeam === "B") b += 20;

    setRounds((prev) => [...prev, { a, b }]);
    setPointsA("");
    setCapotTeam("none");
    setBeloteTeam("none");
    showToast(`Manche ${rounds.length + 1} enregistrée`);
  }

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-2xl rounded-2xl card-shadow p-4 flex flex-col gap-4">
      {ToastNode}
      {gameOver && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="rounded-xl p-3 flex items-center gap-2">
          <Confetti />
          <Trophy size={18} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">
            {winnerName} remporte la partie ({totals.a} - {totals.b}) !
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {[{ name: teamA, val: totals.a }, { name: teamB, val: totals.b }].map((t) => (
          <div key={t.name} style={{ background: FELT, color: PAPER }} className="rounded-xl p-3 text-center">
            <div style={fontBody} className="text-sm truncate opacity-90">{t.name}</div>
            <div style={{ ...fontMono, fontSize: 30, color: GOLD, fontWeight: 700 }}>{t.val}</div>
          </div>
        ))}
      </div>

      {rounds.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
            <tbody>
              {rounds.map((r, i) => (
                <tr key={i} style={{ background: i % 2 === 0 ? PAPER : PAPER_ALT }}>
                  <td style={{ ...fontMono, color: "#9a9080" }} className="px-2 py-1">#{i + 1}</td>
                  <td style={fontMono} className="px-2 py-1 text-center">{r.a}</td>
                  <td style={fontMono} className="px-2 py-1 text-center">{r.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ borderTop: `2px dashed ${PAPER_LINE}` }} className="pt-3 flex flex-col gap-3">
        <p style={{ ...fontBody, fontWeight: 600 }} className="text-sm">Nouvelle manche</p>

        <div className="flex flex-col gap-1">
          <span style={fontBody} className="text-xs opacity-70">Capot (une équipe fait tous les plis) ?</span>
          <div className="flex gap-2">
            {[["none", "Non"], ["A", teamA], ["B", teamB]].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setCapotTeam(val)}
                style={{ background: capotTeam === val ? FELT : PAPER_LINE, color: capotTeam === val ? PAPER : INK, ...fontBody }}
                className="rounded-lg px-3 py-1.5 text-sm flex-1 truncate"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {capotTeam === "none" && (
          <label className="flex flex-col gap-1">
            <span style={fontBody} className="text-xs opacity-70">Points réalisés par {teamA} (0-162, le reste va à {teamB})</span>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              max="162"
              value={pointsA}
              onChange={(e) => setPointsA(e.target.value)}
              placeholder="82"
              style={{ ...fontMono, fontSize: 16, borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent" }}
              className="w-24 text-center outline-none py-1"
            />
          </label>
        )}

        <div className="flex flex-col gap-1">
          <span style={fontBody} className="text-xs opacity-70">Belote-Rebelote (+20) pour :</span>
          <div className="flex gap-2">
            {[["none", "Aucune"], ["A", teamA], ["B", teamB]].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setBeloteTeam(val)}
                style={{ background: beloteTeam === val ? RED : PAPER_LINE, color: beloteTeam === val ? PAPER : INK, ...fontBody }}
                className="rounded-lg px-3 py-1.5 text-sm flex-1 truncate"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button onClick={addRound} style={{ background: RED, color: PAPER, ...fontBody }} className="self-start rounded-xl px-4 py-2 font-semibold flex items-center gap-2">
          <Plus size={16} /> Valider la manche
        </button>
      </div>
    </div>
  );
}

export default function BeloteCounter({ onBack }) {
  const [stage, setStage] = usePersistentState("belote:stage", "setup");
  const [teamA, setTeamA] = usePersistentState("belote:teamA", "Nous");
  const [teamB, setTeamB] = usePersistentState("belote:teamB", "Eux");
  const [target, setTarget] = usePersistentState("belote:target", 501);
  const [resetKey, setResetKey] = usePersistentState("belote:resetKey", 0);

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.belote}
        rules={RULES.belote}
        title="Belote"
        icon={<Heart size={22} color={PAPER} />}
        onBack={onBack}
        showResetControls={stage === "play"}
        onClearScores={() => {
          localStorage.removeItem("belote:rounds");
          setResetKey((k) => k + 1);
        }}
        onNewSetup={() => {
          localStorage.removeItem("belote:rounds");
          setStage("setup");
        }}
      />
      {stage === "setup" && (
        <Setup
          onReady={(a, b, t) => {
            setTeamA(a);
            setTeamB(b);
            setTarget(t);
            setStage("play");
            setResetKey((k) => k + 1);
          }}
        />
      )}
      {stage === "play" && <Play key={resetKey} teamA={teamA} teamB={teamB} target={target} />}
    </GameScreen>
  );
}
