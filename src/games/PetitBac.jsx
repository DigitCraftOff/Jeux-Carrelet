import React from "react";
import { Type } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import AiPetitBac from "./AiPetitBac.jsx";
import OnlinePetitBac from "./OnlinePetitBac.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { INK, PAPER, PAPER_LINE, FELT, fontDisplay, fontBody, GAME_ACCENTS } from "../theme.js";
import { RULES } from "../rulesContent.js";

function ModePicker({ onPick }) {
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu jouer ?</p>
      <button onClick={() => onPick("ai")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🤖 Contre des bots (choisis le nombre)
      </button>
      <button onClick={() => onPick("online")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🌐 En ligne, jusqu'à 6 joueurs (code de salon)
      </button>
    </div>
  );
}

export default function PetitBac({ onBack }) {
  const [mode, setMode] = usePersistentState("petitbac:mode", null);

  function fullReset() {
    localStorage.removeItem("petitbac-online:amHost");
    localStorage.removeItem("petitbac-ai:config");
    localStorage.removeItem("petitbac-ai:state");
    setMode(null);
  }

  return (
    <GameScreen>
      <GameHeader accent={GAME_ACCENTS.petitbac} rules={RULES.petitbac} title="Petit Bac" icon={<Type size={20} color={PAPER} />} onBack={onBack} showResetControls={mode !== null} singleAction onNewSetup={fullReset} />
      {mode === null && <ModePicker onPick={setMode} />}
      {mode === "ai" && <AiPetitBac />}
      {mode === "online" && <OnlinePetitBac onLeave={() => setMode(null)} />}
    </GameScreen>
  );
}
