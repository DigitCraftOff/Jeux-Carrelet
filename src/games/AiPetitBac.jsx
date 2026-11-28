import React, { useState, useEffect } from "react";
import { Type, Bot } from "lucide-react";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useProfileName } from "../hooks/useProfileName.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, RED, fontDisplay, fontBody } from "../theme.js";
import { initPetitBacState, createPetitBacReducer } from "./petitBacEngine.js";
import { CATEGORIES, aiAnswerFor } from "./petitBacWords.js";
import { TableView } from "./OnlinePetitBac.jsx";

const ALL_SEATS = ["A", "B", "C", "D", "E", "F"];
const BOT_NAMES = ["Robot Malin", "Bot Rusé", "IA Curieuse", "Bot Éclair", "Robot Sage"];

function useDictionary() {
  const [dict, setDict] = useState(null);
  useEffect(() => {
    fetch("/ods8.txt")
      .then((r) => r.text())
      .then((text) => setDict(new Set(text.split("\n").map((w) => w.trim()).filter(Boolean))))
      .catch(() => setDict(new Set()));
  }, []);
  return dict;
}

function NicknamePrompt({ onReady }) {
  const [name, setName] = useState("");
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-4 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <Type size={22} color={PAPER} />
      </div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu t'appeler ?</p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Ton pseudo"
        maxLength={16}
        autoFocus
        style={{ ...fontBody, border: `2px solid ${PAPER_LINE}`, borderRadius: 10, padding: "10px 14px", fontSize: 16, width: "100%" }}
        className="outline-none text-center"
      />
      <button onClick={() => onReady(name.trim() || "Toi")} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
        Continuer
      </button>
    </div>
  );
}

function SetupPicker({ onPick }) {
  const [botCount, setBotCount] = useState(2);
  const [rounds, setRounds] = useState(5);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <Type size={22} color={PAPER} />
      </div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Contre combien de bots ?</p>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => setBotCount(n)} style={{ background: botCount === n ? FELT : PAPER_LINE, color: botCount === n ? PAPER : INK, fontFamily: "'Space Mono', monospace" }} className="w-10 h-10 rounded-lg font-bold text-sm">
            {n}
          </button>
        ))}
      </div>
      <div className="flex flex-col items-center gap-2 w-full">
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">Nombre de manches</span>
        <div className="flex gap-2">
          {[3, 5, 8].map((n) => (
            <button key={n} onClick={() => setRounds(n)} style={{ background: rounds === n ? FELT : PAPER_LINE, color: rounds === n ? PAPER : INK, fontFamily: "'Space Mono', monospace" }} className="w-10 h-10 rounded-lg font-bold text-sm">
              {n}
            </button>
          ))}
        </div>
      </div>
      <button onClick={() => onPick(botCount, rounds)} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
        Commencer
      </button>
    </div>
  );
}

export default function AiPetitBac() {
  const dictionary = useDictionary();
  const [myName, setMyName] = useProfileName();
  const [config, setConfig] = usePersistentState("petitbac-ai:config", null);
  const [state, setState] = usePersistentState("petitbac-ai:state", null);

  // A game saved before pseudos/strict validation existed won't have `names` —
  // rather than resume that older shape, start fresh.
  React.useEffect(() => {
    if (state && state.names === undefined) {
      setConfig(null);
      setState(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function dispatch(msg) {
    setState((s) => createPetitBacReducer(dictionary)(s, msg));
  }

  // Bots fill in their answers, one at a time with a natural-feeling delay, as
  // soon as a round starts. They never dispute answers during reveal — their
  // words always come straight from the word bank, so they auto-validate
  // against the category list the same way a human's exact-matching answer would.
  React.useEffect(() => {
    if (!state || state.phase !== "playing") return;
    const botSeats = state.seats.slice(1); // seat "A" is always the human
    const timers = [];
    botSeats.forEach((seat, botIdx) => {
      CATEGORIES.forEach((cat, catIdx) => {
        const alreadyAnswered = state.answers[seat]?.[cat.id];
        if (alreadyAnswered) return;
        const delay = 400 + botIdx * 250 + catIdx * (350 + Math.random() * 500);
        const t = setTimeout(() => {
          const answer = aiAnswerFor(cat.id, state.letter);
          if (answer) dispatch({ type: "setAnswer", seat, categoryId: cat.id, value: answer });
        }, delay);
        timers.push(t);
      });
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.phase, state?.letter]);

  if (!dictionary) {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 text-center">
        <span style={fontBody} className="text-sm">Chargement…</span>
      </div>
    );
  }

  if (!myName) {
    return <NicknamePrompt onReady={setMyName} />;
  }

  if (config === null) {
    return (
      <SetupPicker
        onPick={(botCount, rounds) => {
          const seats = ALL_SEATS.slice(0, botCount + 1);
          const initialNames = { A: myName };
          seats.slice(1).forEach((seat, i) => (initialNames[seat] = BOT_NAMES[i % BOT_NAMES.length]));
          setConfig({ botCount, rounds });
          setState(initPetitBacState(seats, rounds, initialNames));
        }}
      />
    );
  }
  if (!state) return null;

  let extraStatus = null;
  if (state.phase === "playing") {
    const botSeats = state.seats.slice(1);
    const doneCount = botSeats.filter((seat) => CATEGORIES.every((c) => state.answers[seat]?.[c.id])).length;
    extraStatus = (
      <div style={{ background: PAPER_ALT }} className="w-full rounded-lg py-1.5 px-2 flex items-center justify-center gap-1.5">
        <Bot size={13} color="#8d7a52" />
        <span style={{ ...fontBody, color: "#8d7a52", fontSize: 11 }}>
          {doneCount === botSeats.length ? "Tous les bots ont fini" : `${doneCount}/${botSeats.length} bot${botSeats.length > 1 ? "s" : ""} ont fini de répondre`}
        </span>
      </div>
    );
  }

  return <TableView state={state} dispatch={dispatch} mySeat="A" extraStatus={extraStatus} />;
}
