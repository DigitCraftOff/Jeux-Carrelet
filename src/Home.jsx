import React, { useState } from "react";
import { User, Pencil } from "lucide-react";
import GameScreen from "./components/GameScreen.jsx";
import NicknamePrompt from "./components/NicknamePrompt.jsx";
import { useProfileName } from "./hooks/useProfileName.js";
import { PAPER, INK, GOLD, FELT, TERRACOTTA, fontBrand, fontDisplay, fontFun, fontBody } from "./theme.js";

const SHELVES = [
  {
    label: "Dés & cartes",
    games: [
      { id: "yams", name: "Yam's" },
      { id: "belote", name: "Belote" },
      { id: "tarot", name: "Tarot" },
      { id: "rami", name: "Rami" },
      { id: "president", name: "Président" },
      { id: "uno", name: "Uno" },
      { id: "skipbo", name: "Skip-Bo" },
      { id: "skyjo", name: "Skyjo" },
    ],
  },
  {
    label: "Plateau",
    games: [
      { id: "puissance4", name: "Puissance 4" },
      { id: "morpion", name: "Morpion" },
      { id: "dames", name: "Dames" },
    ],
  },
  {
    label: "Ambiance",
    games: [
      { id: "timesup", name: "Time's Up" },
      { id: "petitbac", name: "Petit Bac" },
    ],
  },
];

const EMOJI = { yams: "🎲", belote: "🍷", tarot: "🌙", rami: "🍇", president: "🎩", uno: "🌻", skipbo: "🍀", skyjo: "🪁", puissance4: "🟡", morpion: "⭕", dames: "👸", timesup: "⏳", petitbac: "🍋" };

function GameCard({ g, delay, onSelect }) {
  return (
    <button
      onClick={() => onSelect(g.id)}
      style={{ background: PAPER, border: `3px solid ${FELT}`, boxShadow: `0 5px 0 ${TERRACOTTA}`, animationDelay: `${delay}s`, borderRadius: 22, padding: "14px 8px", minHeight: 112 }}
      className="gs-enter flex flex-col items-center justify-center gap-1.5 active:translate-y-1 transition"
    >
      <span style={{ fontSize: 42, lineHeight: 1 }} aria-hidden>{EMOJI[g.id]}</span>
      <span style={{ ...fontDisplay, color: FELT, fontSize: 20, lineHeight: 1.1 }}>{g.name}</span>
    </button>
  );
}

export default function Home({ onSelect }) {
  const [profileName, setProfileName] = useProfileName();
  const [editingName, setEditingName] = useState(false);

  return (
    <GameScreen tone="cream">
      <div className="w-full max-w-3xl flex flex-col items-center gap-3 mb-6">
        <img src="/illus/titre.png" alt="Le Carrelet" style={{ width: "min(62vw, 260px)", marginTop: 4 }} />
        <img src="/illus/scene.png" alt="" style={{ width: "100%", maxWidth: 520 }} />
        <p style={{ ...fontDisplay, color: FELT, fontSize: 22 }} className="text-center">À table, on joue ! 🎉</p>
        <p style={{ ...fontBody, color: "#6b5a43" }} className="text-sm text-center">Seul contre l'ordi, ou avec tes voisins de table.</p>
        <button
          onClick={() => setEditingName(true)}
          style={{ background: profileName ? GOLD : FELT, color: profileName ? INK : PAPER, border: `2px solid ${INK}`, ...fontBody }}
          className="rounded-full px-4 py-2 text-sm font-semibold flex items-center gap-1.5 active:scale-95 transition"
        >
          <User size={14} /> {profileName ? profileName : "C'est quoi ton prénom ?"} <Pencil size={12} />
        </button>
      </div>

      <div className="w-full max-w-3xl flex flex-col gap-7">
        {SHELVES.map((shelf, shelfIdx) => (
          <div key={shelf.label} className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span style={{ ...fontDisplay, color: FELT, fontSize: 20 }} className="whitespace-nowrap">{shelf.label}</span>
              <div style={{ height: 0, borderTop: `2px dashed ${TERRACOTTA}`, opacity: 0.5, flex: 1 }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
              {shelf.games.map((g, idx) => (
                <GameCard key={g.id} g={g} delay={(shelfIdx * 3 + idx) * 0.04} onSelect={onSelect} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-end justify-center gap-4 mt-8">
        <img src="/illus/chef.png" alt="" style={{ height: 120 }} />
        <p style={{ ...fontFun, color: TERRACOTTA, maxWidth: 130 }} className="text-sm mb-8 font-bold text-center">Bon appétit et bonne partie !</p>
        <img src="/illus/serveur.png" alt="" style={{ height: 120 }} />
      </div>
      <p style={{ ...fontBody, color: "#9a8a6e", fontSize: 10 }} className="text-center mb-3">version du {__BUILD__}</p>
      {editingName && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 50 }}
          className="flex items-center justify-center p-4"
          onClick={() => setEditingName(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full flex justify-center">
            <NicknamePrompt
              initial={profileName || ""}
              subtitle="Ton pseudo est enregistré sur cet appareil et utilisé dans tous les jeux."
              onReady={(n) => {
                setProfileName(n);
                setEditingName(false);
              }}
            />
          </div>
        </div>
      )}
    </GameScreen>
  );
}
