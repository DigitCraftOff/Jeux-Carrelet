import React from "react";
import { Heart } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import BeloteCounter from "./BeloteCounter.jsx";
import Belote4 from "./Belote4.jsx";
import OnlineBelote from "./OnlineBelote.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { INK, PAPER, PAPER_LINE, FELT, fontDisplay, fontBody, GAME_ACCENTS } from "../theme.js";
import { RULES } from "../rulesContent.js";

function ModePicker({ onPick }) {
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu jouer ?</p>
      <button onClick={() => onPick("play")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🤖 Contre l'IA (toi + partenaire IA vs 2 IA)
      </button>
      <button onClick={() => onPick("online")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🌐 En ligne, 2 à 4 joueurs (code de salon)
      </button>
      <button onClick={() => onPick("counter")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🧮 Compteur simple (avec un vrai jeu de cartes, entre humains)
      </button>
      <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center mt-1">
        Contre l'IA ou en ligne, l'enchère est simplifiée : chacun annonce directement une couleur ou passe (pas de carte retournée).
      </p>
    </div>
  );
}

export default function Belote({ onBack }) {
  const [mode, setMode] = usePersistentState("belote:mode", null);

  function fullReset() {
    localStorage.removeItem("belote4:dealer");
    localStorage.removeItem("belote4:scores");
    localStorage.removeItem("belote-online:amHost");
    setMode(null);
  }

  if (mode === "play") return <Belote4 onBack={onBack} />;
  if (mode === "counter") return <BeloteCounter onBack={onBack} />;

  return (
    <GameScreen>
      <GameHeader accent={GAME_ACCENTS.belote} rules={RULES.belote} title="Belote" icon={<Heart size={22} color={PAPER} />} onBack={onBack} showResetControls={mode !== null} singleAction onNewSetup={fullReset} />
      {mode === null && <ModePicker onPick={setMode} />}
      {mode === "online" && <OnlineBelote onLeave={() => setMode(null)} />}
    </GameScreen>
  );
}
