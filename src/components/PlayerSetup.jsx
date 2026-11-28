import React, { useState } from "react";
import { Users, ArrowRight } from "lucide-react";
import Die from "./Die.jsx";
import { INK, PAPER, PAPER_LINE, RED, FELT, fontDisplay, fontBody, fontMono } from "../theme.js";

export default function PlayerSetup({ title, min = 2, max = 8, defaultCount = 3, startLabel = "Commencer", onReady }) {
  const [step, setStep] = useState("count");
  const [count, setCount] = useState(defaultCount);
  const [names, setNames] = useState([]);

  function goToNames() {
    setNames(Array.from({ length: count }, () => ""));
    setStep("names");
  }

  function submit() {
    const final = names.map((n, i) => n.trim() || `Joueur ${i + 1}`);
    onReady(final);
  }

  if (step === "count") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl p-6 card-shadow flex flex-col items-center gap-5">
        <Users size={30} color={FELT} />
        <p style={{ ...fontDisplay, fontSize: 26, textAlign: "center" }}>{title}</p>
        <div className="flex items-center gap-4">
          <button onClick={() => setCount((c) => Math.max(min, c - 1))} style={{ background: FELT, color: PAPER }} className="w-10 h-10 rounded-full text-xl font-bold">
            −
          </button>
          <span style={{ ...fontMono, fontSize: 32, minWidth: 40, textAlign: "center" }}>{count}</span>
          <button onClick={() => setCount((c) => Math.min(max, c + 1))} style={{ background: FELT, color: PAPER }} className="w-10 h-10 rounded-full text-xl font-bold">
            +
          </button>
        </div>
        <button onClick={goToNames} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold flex items-center justify-center gap-2 mt-2">
          Continuer <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl p-6 card-shadow flex flex-col gap-4">
      <p style={{ ...fontDisplay, fontSize: 26, textAlign: "center" }}>Les joueurs</p>
      <div className="flex flex-col gap-3">
        {names.map((n, i) => (
          <div key={i} className="flex items-center gap-2">
            <Die n={(i % 6) + 1} size={22} />
            <input
              value={n}
              onChange={(e) => {
                const copy = [...names];
                copy[i] = e.target.value;
                setNames(copy);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  if (i === names.length - 1) submit();
                  else document.getElementById(`ps-input-${i + 1}`)?.focus();
                }
              }}
              id={`ps-input-${i}`}
              placeholder={`Joueur ${i + 1}`}
              style={{ ...fontBody, borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent", fontSize: 16 }}
              className="flex-1 py-1.5 outline-none focus:border-current min-w-0"
            />
          </div>
        ))}
      </div>
      <button onClick={submit} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold flex items-center justify-center gap-2 mt-1">
        {startLabel} <ArrowRight size={18} />
      </button>
    </div>
  );
}
