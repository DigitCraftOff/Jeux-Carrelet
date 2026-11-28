import React from "react";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { Sparkles } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import PlayerSetup from "../components/PlayerSetup.jsx";
import RoundTracker from "../components/RoundTracker.jsx";
import AiUno from "./AiUno.jsx";
import OnlineUno from "./OnlineUno.jsx";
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
        🌐 En ligne, 2 à 5 joueurs (code de salon)
      </button>
      <button onClick={() => onPick("counter")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🧮 Compteur simple (avec un vrai jeu de cartes)
      </button>
    </div>
  );
}

export default function Uno({ onBack }) {
  const [topMode, setTopMode] = usePersistentState("uno:topMode", null); // null | 'ai' | 'online' | 'counter'
  const [players, setPlayers] = usePersistentState("uno:players", []);
  const [resetKey, setResetKey] = usePersistentState("uno:resetKey", 0);

  function fullReset() {
    localStorage.removeItem("uno:rounds:v2");
    localStorage.removeItem("uno-online:amHost");
    localStorage.removeItem("uno-ai:count");
    localStorage.removeItem("uno-ai:state");
    setTopMode(null);
    setPlayers([]);
  }

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.uno}
        rules={RULES.uno}
        title="Uno"
        icon={<Sparkles size={22} color={PAPER} />}
        onBack={onBack}
        showResetControls={topMode !== null}
        singleAction={topMode !== "counter"}
        onClearScores={() => {
          localStorage.removeItem("uno:rounds:v2");
          setResetKey((k) => k + 1);
        }}
        onNewSetup={fullReset}
      />
      {topMode === null && <TopModePicker onPick={setTopMode} />}
      {topMode === "ai" && <AiUno />}
      {topMode === "online" && <OnlineUno onLeave={() => setTopMode(null)} />}

      {topMode === "counter" && players.length === 0 && (
        <PlayerSetup
          title="Combien de joueurs ?"
          min={2}
          max={8}
          defaultCount={3}
          startLabel="Commencer"
          onReady={setPlayers}
        />
      )}
      {topMode === "counter" && players.length > 0 && (
        <RoundTracker
          key={resetKey}
          storageKey="uno:rounds:v2"
          players={players}
          mode="winnerTakesPoints"
          scoreDirection="high"
          threshold={500}
          thresholdLabel="quelqu'un a atteint 500"
          rulesHint="À chaque manche, sélectionne le gagnant : il empoche les points des cartes restantes des autres (chiffres = valeur faciale, +2/+4/Passe/Inversé = 20, Joker = 50). Premier à 500 points gagne."
        />
      )}
    </GameScreen>
  );
}
