import React, { useState, useRef, useEffect } from "react";
import { Shuffle, RefreshCw } from "lucide-react";
import Die from "./Die.jsx";
import { INK, PAPER_LINE, FELT, PAPER, GOLD, RED, fontBody, fontMono } from "../theme.js";

function randomFace() {
  return 1 + Math.floor(Math.random() * 6);
}

export default function DiceRoller({ onChange, maxRolls = 3 }) {
  const [values, setValues] = useState(() => Array.from({ length: 5 }, randomFace));
  const [held, setHeld] = useState([false, false, false, false, false]);
  const [rolling, setRolling] = useState(false);
  const [rollsUsed, setRollsUsed] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!rolling) onChange?.({ values, rollsUsed, rollsLeft: maxRolls - rollsUsed });
  }, [values, rolling, rollsUsed]); // eslint-disable-line react-hooks/exhaustive-deps

  const rollsLeft = maxRolls - rollsUsed;
  const canRoll = rollsLeft > 0 && !rolling;

  function roll() {
    if (!canRoll) return;
    setRolling(true);
    let ticks = 0;
    intervalRef.current = setInterval(() => {
      ticks += 1;
      setValues((prev) => prev.map((v, i) => (held[i] ? v : randomFace())));
      if (ticks >= 8) {
        clearInterval(intervalRef.current);
        setValues((prev) => prev.map((v, i) => (held[i] ? v : randomFace())));
        setRolling(false);
        setRollsUsed((r) => r + 1);
      }
    }, 70);
  }

  function toggleHold(i) {
    if (rolling) return;
    setHeld((prev) => prev.map((h, idx) => (idx === i ? !h : h)));
  }

  function resetAll() {
    if (rolling) return;
    setHeld([false, false, false, false, false]);
    setValues(Array.from({ length: 5 }, randomFace));
    setRollsUsed(0);
  }

  const sum = values.reduce((s, v) => s + v, 0);

  return (
    <div style={{ background: FELT, border: `2px solid ${PAPER_LINE}` }} className="w-full rounded-xl p-3 flex flex-col items-center gap-3">
      <style>{`
        @keyframes dice-shake { 0%, 100% { transform: rotate(0deg) scale(1); } 25% { transform: rotate(-8deg) scale(1.05); } 75% { transform: rotate(8deg) scale(1.05); } }
      `}</style>

      <div className="flex items-center gap-1.5">
        {Array.from({ length: maxRolls }).map((_, i) => (
          <div key={i} style={{ width: 22, height: 22, borderRadius: "50%", background: i < rollsUsed ? GOLD : "rgba(250,245,230,0.15)", border: `1.5px solid ${i < rollsUsed ? GOLD : PAPER_LINE}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ ...fontMono, fontSize: 10, color: i < rollsUsed ? INK : PAPER_LINE, fontWeight: 700 }}>{i + 1}</span>
          </div>
        ))}
        <span style={{ ...fontBody, color: rollsLeft === 0 ? RED : PAPER_LINE }} className="text-xs ml-1">
          {rollsLeft === 0 ? "Plus de lancer — choisis une case" : `${rollsLeft} lancer${rollsLeft > 1 ? "s" : ""} restant${rollsLeft > 1 ? "s" : ""}`}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap justify-center" style={{ opacity: rollsUsed === 0 && !rolling ? 0.35 : 1, transition: "opacity 0.2s ease" }}>
        {values.map((v, i) => (
          <div key={i} style={{ animation: rolling && !held[i] ? "dice-shake 0.14s ease-in-out infinite" : "none" }}>
            <Die n={v} size={40} held={held[i]} onClick={() => toggleHold(i)} />
          </div>
        ))}
      </div>
      {rollsUsed === 0 && !rolling && (
        <span style={{ ...fontBody, color: PAPER_LINE }} className="text-xs">
          Touche « Lancer » pour commencer
        </span>
      )}
      {rollsUsed > 0 && !rolling && (
        <span style={{ ...fontMono, color: GOLD }} className="text-xs font-bold">
          Somme des 5 dés : {sum}
        </span>
      )}
      <div className="flex items-center gap-2">
        <button
          onClick={roll}
          disabled={!canRoll}
          style={{ background: PAPER, color: INK, ...fontBody, opacity: canRoll ? 1 : 0.4 }}
          className="rounded-full px-4 py-2 text-sm font-semibold flex items-center gap-2 active:scale-95 transition"
        >
          <Shuffle size={14} /> {rolling ? "Ça roule…" : `Lancer (${rollsUsed}/${maxRolls})`}
        </button>
        <button onClick={resetAll} disabled={rolling} style={{ background: "transparent", border: `1.5px solid ${PAPER}`, color: PAPER, ...fontBody }} className="rounded-full px-3 py-2 text-sm flex items-center gap-2 active:scale-95 transition">
          <RefreshCw size={14} /> Recommencer ce tour
        </button>
      </div>
      <span style={{ color: PAPER_LINE, ...fontBody }} className="text-xs text-center">
        Touche un dé pour le garder (fond doré), puis « Lancer » pour relancer les autres.
      </span>
    </div>
  );
}
