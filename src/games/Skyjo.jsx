import React from "react";
import { Layers } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import PlayerSetup from "../components/PlayerSetup.jsx";
import RoundTracker from "../components/RoundTracker.jsx";
import AiSkyjo from "./AiSkyjo.jsx";
import OnlineSkyjo from "./OnlineSkyjo.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { INK, PAPER, PAPER_LINE, FELT, fontDisplay, fontBody, GAME_ACCENTS } from "../theme.js";
import { RULES } from "../rulesContent.js";

function TopModePicker({ onPick }) {
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu jouer ?</p>
      <button onClick={() => onPick("ai")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🤖 Contre l'IA (choisis le nombre de joueurs)
      </button>
      <button onClick={() => onPick("online")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🌐 En ligne, 2 à 4 joueurs (code de salon)
      </button>
      <button onClick={() => onPick("counter")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🧮 Compteur simple (avec un vrai jeu de cartes)
      </button>
    </div>
  );
}

export default function Skyjo({ onBack }) {
  const [topMode, setTopMode] = usePersistentState("skyjo:topMode", null);
  const [players, setPlayers] = usePersistentState("skyjo:players", []);
  const [resetKey, setResetKey] = usePersistentState("skyjo:resetKey", 0);

  function fullReset() {
    localStorage.removeItem("skyjo:rounds");
    localStorage.removeItem("skyjo-online:amHost");
    localStorage.removeItem("skyjo-ai:count");
    localStorage.removeItem("skyjo-ai:state");
    setTopMode(null);
    setPlayers([]);
  }

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.skyjo}
        rules={RULES.skyjo}
        title="Skyjo"
        icon={<Layers size={22} color={PAPER} />}
        onBack={onBack}
        showResetControls={topMode !== null}
        singleAction={topMode !== "counter"}
        onClearScores={() => {
          localStorage.removeItem("skyjo:rounds");
          setResetKey((k) => k + 1);
        }}
        onNewSetup={fullReset}
      />
      {topMode === null && <TopModePicker onPick={setTopMode} />}
      {topMode === "ai" && <AiSkyjo />}
      {topMode === "online" && <OnlineSkyjo onLeave={() => setTopMode(null)} />}

      {topMode === "counter" && players.length === 0 && (
        <PlayerSetup title="Combien de joueurs ?" min={2} max={8} defaultCount={3} startLabel="Commencer" onReady={setPlayers} />
      )}
      {topMode === "counter" && players.length > 0 && (
        <RoundTracker
          key={resetKey}
          storageKey="skyjo:rounds"
          players={players}
          mode="freeEntry"
          threshold={100}
          thresholdLabel="quelqu'un a atteint 100"
          doublingRule
          rulesHint="Chaque joueur entre le total de ses cartes retournées à la fin de la manche (les valeurs négatives comptent). Le score le plus bas gagne. La partie s'arrête dès qu'un joueur atteint 100."
        />
      )}
    </GameScreen>
  );
}
