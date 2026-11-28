import React, { useState, useMemo } from "react";
import { Crown, Skull, Trophy, RefreshCw } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import PlayerSetup from "../components/PlayerSetup.jsx";
import { useToast } from "../components/Toast.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, fontDisplay, fontBody, fontMono, GAME_ACCENTS } from "../theme.js";
import { RULES } from "../rulesContent.js";
import { AiPresident, OnlinePresidentCards } from "./PresidentCards.jsx";

function titleFor(rank, total) {
  if (rank === 0) return "Président";
  if (rank === 1 && total >= 4) return "Vice-Président";
  if (rank === total - 1) return "Trou du Cul";
  if (rank === total - 2 && total >= 4) return "Vice-Trou du Cul";
  return "Neutre";
}

const TITLE_POINTS = { "Président": 2, "Vice-Président": 1, "Neutre": 0, "Vice-Trou du Cul": -1, "Trou du Cul": -2 };

function Play({ players: names }) {
  const [rounds, setRounds] = usePersistentState("president:rounds", []);
  const [order, setOrder] = useState([]); // names picked so far this round, in finishing order
  const { showToast, ToastNode } = useToast();

  const remaining = names.filter((n) => !order.includes(n));

  function pick(name) {
    const newOrder = [...order, name];
    setOrder(newOrder);
    if (newOrder.length === names.length) {
      setRounds((prev) => [...prev, { order: newOrder }]);
      setOrder([]);
      showToast(`Manche ${rounds.length + 1} enregistrée`);
    }
  }

  const titleCounts = useMemo(() => {
    const counts = Object.fromEntries(names.map((n) => [n, { "Président": 0, "Vice-Président": 0, "Neutre": 0, "Vice-Trou du Cul": 0, "Trou du Cul": 0, points: 0 }]));
    rounds.forEach((r) => {
      r.order.forEach((name, rank) => {
        const title = titleFor(rank, names.length);
        counts[name][title] += 1;
        counts[name].points += TITLE_POINTS[title];
      });
    });
    return counts;
  }, [rounds, names]);

  const maxPoints = Math.max(...names.map((n) => titleCounts[n].points));
  const leaderName = names.find((n) => titleCounts[n].points === maxPoints);

  function restart() {
    setRounds([]);
    setOrder([]);
  }

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-2xl rounded-2xl card-shadow p-4 flex flex-col gap-4">
      {ToastNode}

      {rounds.length > 0 && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="rounded-xl p-3 flex items-center gap-2">
          <Trophy size={18} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">
            {leaderName} mène le classement général ({titleCounts[leaderName].points > 0 ? "+" : ""}{titleCounts[leaderName].points})
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-xs" style={{ borderCollapse: "separate", borderSpacing: 0, WebkitOverflowScrolling: "touch" }}>
          <thead>
            <tr>
              <th style={{ background: FELT, color: PAPER, ...fontDisplay, fontSize: 14, minWidth: 90, width: 90 }} className="px-2 py-2 text-left">Joueur</th>
              <th style={{ background: FELT, color: PAPER, ...fontDisplay, fontSize: 14 }} className="px-1 py-2 text-center">👑</th>
              <th style={{ background: FELT, color: PAPER, ...fontDisplay, fontSize: 14 }} className="px-1 py-2 text-center">VP</th>
              <th style={{ background: FELT, color: PAPER, ...fontDisplay, fontSize: 14 }} className="px-1 py-2 text-center">VT</th>
              <th style={{ background: FELT, color: PAPER, ...fontDisplay, fontSize: 14 }} className="px-1 py-2 text-center">💩</th>
              <th style={{ background: FELT, color: PAPER, ...fontDisplay, fontSize: 14 }} className="px-2 py-2 text-center">Pts</th>
            </tr>
          </thead>
          <tbody>
            {names.map((n, i) => (
              <tr key={n} style={{ background: i % 2 === 0 ? PAPER : PAPER_ALT }}>
                <td style={{ ...fontBody, fontWeight: 600 }} className="px-2 py-2 truncate">{n}</td>
                <td style={fontMono} className="px-1 py-2 text-center">{titleCounts[n]["Président"]}</td>
                <td style={fontMono} className="px-1 py-2 text-center">{titleCounts[n]["Vice-Président"]}</td>
                <td style={fontMono} className="px-1 py-2 text-center">{titleCounts[n]["Vice-Trou du Cul"]}</td>
                <td style={fontMono} className="px-1 py-2 text-center">{titleCounts[n]["Trou du Cul"]}</td>
                <td style={{ ...fontMono, fontWeight: 700, color: titleCounts[n].points === maxPoints && maxPoints !== 0 ? "#2e7d32" : INK }} className="px-2 py-2 text-center">
                  {titleCounts[n].points}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ borderTop: `2px dashed ${PAPER_LINE}` }} className="pt-3 flex flex-col gap-2">
        <p style={{ ...fontBody, fontWeight: 600 }} className="text-sm">
          Fin de manche : tape les joueurs dans l'ordre d'arrivée (1er = Président, dernier = Trou du Cul)
        </p>

        {order.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {order.map((n, i) => (
              <span key={n} style={{ background: FELT, color: PAPER, ...fontBody }} className="rounded-full px-3 py-1 text-xs flex items-center gap-1">
                {i + 1}. {n}
                {i === 0 && <Crown size={12} color={GOLD} />}
                {i === order.length - 1 && order.length === names.length && <Skull size={12} />}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {remaining.map((n) => (
            <button key={n} onClick={() => pick(n)} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="rounded-full px-4 py-2 text-sm font-medium active:scale-95 transition">
              {n}
            </button>
          ))}
        </div>

        {order.length > 0 && (
          <button onClick={() => setOrder([])} style={{ background: "transparent", color: "#6b6250", ...fontBody }} className="self-start text-xs">
            Recommencer le classement de cette manche
          </button>
        )}
      </div>

      <button onClick={restart} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="self-center text-xs flex items-center gap-1">
        <RefreshCw size={12} /> Recommencer la partie
      </button>
    </div>
  );
}

function TopModePicker({ onPick }) {
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu jouer ?</p>
      <button onClick={() => onPick("ai")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🤖 Contre l'ordi (3 à 6 joueurs)
      </button>
      <button onClick={() => onPick("online")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🔒 En salon privé (2 à 6 joueurs)
      </button>
      <button onClick={() => onPick("local")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🧮 Compteur (avec un vrai jeu de cartes)
      </button>
    </div>
  );
}

export default function President({ onBack }) {
  const [topMode, setTopMode] = usePersistentState("president:topMode", null);
  const [stage, setStage] = usePersistentState("president:stage", "setup");
  const [players, setPlayers] = usePersistentState("president:players", []);

  const effectiveStage = players.length === 0 && stage !== "setup" ? "setup" : stage;
  const [resetKey, setResetKey] = usePersistentState("president:resetKey", 0);

  function fullReset() {
    localStorage.removeItem("president:rounds");
    localStorage.removeItem("president-ai:count");
    localStorage.removeItem("president-ai:state");
    setTopMode(null);
    setStage("setup");
    setPlayers([]);
  }

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.president}
        rules={RULES.president}
        title="Président"
        icon={<Crown size={18} color={PAPER} />}
        onBack={onBack}
        showResetControls={topMode !== null}
        singleAction={topMode === "online" || topMode === "ai"}
        onClearScores={() => {
          localStorage.removeItem("president:rounds");
          setResetKey((k) => k + 1);
        }}
        onNewSetup={fullReset}
      />
      {topMode === null && <TopModePicker onPick={setTopMode} />}
      {topMode === "ai" && <AiPresident />}
      {topMode === "online" && <OnlinePresidentCards onLeave={() => setTopMode(null)} />}

      {topMode === "local" && effectiveStage === "setup" && (
        <PlayerSetup
          title="Combien de joueurs ?"
          min={3}
          max={8}
          defaultCount={4}
          startLabel="Commencer la partie"
          onReady={(names) => {
            setPlayers(names);
            setStage("play");
          }}
        />
      )}
      {topMode === "local" && effectiveStage === "play" && <Play key={resetKey} players={players} />}
    </GameScreen>
  );
}
