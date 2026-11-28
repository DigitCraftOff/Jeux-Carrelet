import React from "react";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { Spade } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import PlayerSetup from "../components/PlayerSetup.jsx";
import RoundTracker from "../components/RoundTracker.jsx";
import AiRami from "./AiRami.jsx";
import OnlineRami from "./OnlineRami.jsx";
import { INK, PAPER, PAPER_LINE, FELT, fontDisplay, fontBody, GAME_ACCENTS } from "../theme.js";
import { RULES } from "../rulesContent.js";

function ModePicker({ onPick }) {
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
        🧮 Compteur simple (avec un vrai jeu de cartes, entre humains)
      </button>
    </div>
  );
}

export default function Rami({ onBack }) {
  const [mode, setMode] = usePersistentState("rami:mode", null);
  const [players, setPlayers] = usePersistentState("rami:players", []);
  const [resetKey, setResetKey] = usePersistentState("rami:resetKey", 0);

  function fullReset() {
    localStorage.removeItem("rami:rounds");
    localStorage.removeItem("rami:totals");
    localStorage.removeItem("rami-online:amHost");
    localStorage.removeItem("rami-ai:count");
    localStorage.removeItem("rami-ai:state");
    setMode(null);
    setPlayers([]);
  }

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.rami}
        rules={RULES.rami}
        title="Rami"
        icon={<Spade size={22} color={PAPER} />}
        onBack={onBack}
        showResetControls={mode !== null}
        singleAction={mode !== "counter"}
        onClearScores={() => {
          localStorage.removeItem("rami:rounds");
          setResetKey((k) => k + 1);
        }}
        onNewSetup={fullReset}
      />
      {mode === null && <ModePicker onPick={setMode} />}
      {mode === "ai" && <AiRami />}
      {mode === "online" && <OnlineRami onLeave={() => setMode(null)} />}

      {mode === "counter" && players.length === 0 && (
        <PlayerSetup title="Combien de joueurs ?" min={2} max={6} defaultCount={4} startLabel="Commencer la partie" onReady={setPlayers} />
      )}
      {mode === "counter" && players.length > 0 && (
        <RoundTracker
          key={resetKey}
          storageKey="rami:rounds"
          players={players}
          mode="winnerZero"
          threshold={100}
          thresholdLabel="quelqu'un a atteint 100"
          rulesHint="À chaque manche, sélectionne le gagnant (0 point) puis entre le total des cartes restantes en main des autres joueurs. Le score le plus bas gagne. La partie s'arrête dès qu'un joueur atteint 100."
        />
      )}
    </GameScreen>
  );
}
