import React from "react";
import { Moon } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import TarotCounter from "./TarotCounter.jsx";
import Tarot4 from "./Tarot4.jsx";
import OnlineTarot from "./OnlineTarot.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { INK, PAPER, PAPER_LINE, FELT, fontDisplay, fontBody, GAME_ACCENTS } from "../theme.js";
import { RULES } from "../rulesContent.js";

function ModePicker({ onPick }) {
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu jouer ?</p>
      <button onClick={() => onPick("play")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🤖 Contre l'IA (4 joueurs, cartes distribuées)
      </button>
      <button onClick={() => onPick("online")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🌐 En ligne, 2 à 4 joueurs (code de salon)
      </button>
      <button onClick={() => onPick("counter")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🧮 Compteur simple (3 à 5 joueurs, avec un vrai jeu de cartes)
      </button>
      <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center mt-1">
        Contre l'IA ou en ligne : 4 joueurs fixes, les 4 contrats (Petite à Garde contre le chien).
      </p>
    </div>
  );
}

export default function Tarot({ onBack }) {
  const [mode, setMode] = usePersistentState("tarot:mode", null);

  function fullReset() {
    localStorage.removeItem("tarot4:dealer");
    localStorage.removeItem("tarot4:totals");
    localStorage.removeItem("tarot-online:amHost");
    setMode(null);
  }

  if (mode === "play") return <Tarot4 onBack={onBack} />;
  if (mode === "counter") return <TarotCounter onBack={onBack} />;

  return (
    <GameScreen>
      <GameHeader accent={GAME_ACCENTS.tarot} rules={RULES.tarot} title="Tarot" icon={<Moon size={22} color={PAPER} />} onBack={onBack} showResetControls={mode !== null} singleAction onNewSetup={fullReset} />
      {mode === null && <ModePicker onPick={setMode} />}
      {mode === "online" && <OnlineTarot onLeave={() => setMode(null)} />}
    </GameScreen>
  );
}
