import React, { useState, useEffect, useRef, useMemo } from "react";
import { Timer, Plus, Trophy, Play as PlayIcon, Pause, RefreshCw } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import Confetti from "../components/Confetti.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { RULES } from "../rulesContent.js";
import { AiTimesUp, OnlineTimesUp } from "./TimesUpGame.jsx";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, fontDisplay, fontBody, fontMono, GAME_ACCENTS } from "../theme.js";

const ROUND_LABELS = ["Manche 1 — Décris", "Manche 2 — Un mot", "Manche 3 — Mime"];

function Timer60({ seconds = 60 }) {
  const [remaining, setRemaining] = useState(seconds);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (running && remaining > 0) {
      intervalRef.current = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, remaining]);

  useEffect(() => {
    if (remaining === 0) setRunning(false);
  }, [remaining]);

  function reset() {
    setRunning(false);
    setRemaining(seconds);
  }

  const pct = remaining / seconds;

  return (
    <div style={{ background: FELT, border: `2px solid ${PAPER_LINE}` }} className="w-full rounded-xl p-4 flex flex-col items-center gap-3">
      <div style={{ ...fontMono, fontSize: 44, color: remaining <= 10 ? RED : PAPER, fontWeight: 700 }}>
        0:{String(remaining).padStart(2, "0")}
      </div>
      <div style={{ background: PAPER_LINE, height: 6, borderRadius: 3, width: "100%", overflow: "hidden" }}>
        <div style={{ background: remaining <= 10 ? RED : GOLD, height: "100%", width: `${pct * 100}%`, transition: "width 1s linear" }} />
      </div>
      <div className="flex items-center gap-2">
        <button onClick={() => setRunning((r) => !r)} disabled={remaining === 0} style={{ background: PAPER, color: INK, opacity: remaining === 0 ? 0.5 : 1 }} className="rounded-full px-4 py-2 text-sm font-semibold flex items-center gap-2">
          {running ? <Pause size={14} /> : <PlayIcon size={14} />} {running ? "Pause" : "Top !"}
        </button>
        <button onClick={reset} style={{ background: "transparent", border: `1.5px solid ${PAPER}`, color: PAPER }} className="rounded-full px-3 py-2 text-sm flex items-center gap-2">
          <RefreshCw size={14} /> 1 min
        </button>
      </div>
    </div>
  );
}

function Play({ teamA, teamB }) {
  const [scores, setScores] = usePersistentState("timesup:scores", () => [[0, 0], [0, 0], [0, 0]]); // [round][team]
  const [round, setRound] = usePersistentState("timesup:round", 0);

  function addPoint(team) {
    setScores((prev) => {
      const next = prev.map((r) => [...r]);
      next[round][team] += 1;
      return next;
    });
  }
  function removePoint(team) {
    setScores((prev) => {
      const next = prev.map((r) => [...r]);
      next[round][team] = Math.max(0, next[round][team] - 1);
      return next;
    });
  }

  const totals = useMemo(() => {
    const a = scores.reduce((s, r) => s + r[0], 0);
    const b = scores.reduce((s, r) => s + r[1], 0);
    return { a, b };
  }, [scores]);

  const winnerName = totals.a === totals.b ? null : totals.a > totals.b ? teamA : teamB;

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-lg rounded-2xl card-shadow p-4 flex flex-col gap-4">
      <div className="flex gap-2 justify-center">
        {ROUND_LABELS.map((label, i) => (
          <button key={i} onClick={() => setRound(i)} style={{ background: round === i ? FELT : PAPER_LINE, color: round === i ? PAPER : INK, ...fontBody }} className="rounded-full px-3 py-1.5 text-xs font-medium">
            {label}
          </button>
        ))}
      </div>

      <Timer60 />

      <div className="grid grid-cols-2 gap-3">
        {[{ name: teamA, i: 0 }, { name: teamB, i: 1 }].map((t) => (
          <div key={t.name} style={{ background: FELT, color: PAPER }} className="rounded-xl p-3 flex flex-col items-center gap-2">
            <span style={fontBody} className="text-sm truncate">{t.name}</span>
            <span style={{ ...fontMono, fontSize: 30, color: GOLD, fontWeight: 700 }}>{t.i === 0 ? totals.a : totals.b}</span>
            <div className="flex items-center gap-2">
              <button onClick={() => removePoint(t.i)} style={{ background: PAPER, color: INK }} className="w-8 h-8 rounded-full font-bold">−</button>
              <button onClick={() => addPoint(t.i)} style={{ background: GOLD, color: INK }} className="w-8 h-8 rounded-full font-bold">+</button>
            </div>
          </div>
        ))}
      </div>

      {winnerName && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="rounded-xl p-3 flex items-center gap-2">
          <Confetti count={20} />
          <Trophy size={18} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">{winnerName} mène {totals.a} - {totals.b}</span>
        </div>
      )}

      <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">
        +1 point par mot deviné dans l'équipe qui joue. Passez à la manche suivante quand tous les mots sont repassés.
      </p>
    </div>
  );
}

function TimesUpCounter({ onBack }) {
  const [stage, setStage] = usePersistentState("timesup:stage", "setup");
  const [teamA, setTeamA] = usePersistentState("timesup:teamA", "Équipe 1");
  const [teamB, setTeamB] = usePersistentState("timesup:teamB", "Équipe 2");
  const [resetKey, setResetKey] = usePersistentState("timesup:resetKey", 0);

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.timesup}
        rules={RULES.timesup}
        title="Time's Up"
        icon={<Timer size={18} color={PAPER} />}
        onBack={onBack}
        showResetControls={stage === "play"}
        onClearScores={() => {
          localStorage.removeItem("timesup:scores");
          localStorage.removeItem("timesup:round");
          setResetKey((k) => k + 1);
        }}
        onNewSetup={() => {
          localStorage.removeItem("timesup:scores");
          localStorage.removeItem("timesup:round");
          setStage("setup");
        }}
      />
      {stage === "setup" && (
        <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-4">
          <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Les 2 équipes</p>
          <input value={teamA} onChange={(e) => setTeamA(e.target.value)} placeholder="Équipe 1" style={{ ...fontBody, borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent", fontSize: 16 }} className="py-1.5 outline-none" />
          <input value={teamB} onChange={(e) => setTeamB(e.target.value)} placeholder="Équipe 2" style={{ ...fontBody, borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent", fontSize: 16 }} className="py-1.5 outline-none" />
          <button
            onClick={() => {
              setStage("play");
              setResetKey((k) => k + 1);
            }}
            style={{ background: RED, color: PAPER, ...fontBody }}
            className="w-full rounded-xl py-3 font-semibold mt-1"
          >
            Commencer
          </button>
        </div>
      )}
      {stage === "play" && <Play key={resetKey} teamA={teamA} teamB={teamB} />}
    </GameScreen>
  );
}

export default function TimesUp({ onBack }) {
  const [mode, setMode] = usePersistentState("timesup:mode", null); // null | 'ai' | 'online' | 'counter'
  if (mode === "counter") return <TimesUpCounter onBack={() => setMode(null)} />;
  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.timesup}
        rules={RULES.timesup}
        title="Time's Up"
        icon={<Timer size={18} color={PAPER} />}
        onBack={onBack}
        showResetControls={mode !== null}
        singleAction
        onNewSetup={() => {
          localStorage.removeItem("timesup-ai:state");
          setMode(null);
        }}
      />
      {mode === null && (
        <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
          <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu jouer ?</p>
          <button onClick={() => setMode("ai")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
            🤖 Contre l'ordi
          </button>
          <button onClick={() => setMode("online")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
            🔒 En salon privé (2 à 8 joueurs, chacun sur son téléphone)
          </button>
          <button onClick={() => setMode("counter")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
            ⏱️ Minuteur + score (avec de vraies cartes)
          </button>
        </div>
      )}
      {mode === "ai" && <AiTimesUp />}
      {mode === "online" && <OnlineTimesUp onLeave={() => setMode(null)} />}
    </GameScreen>
  );
}
