import React, { useState, useMemo } from "react";
import { Dices, Moon, Heart, Spade, Layers, Sparkles, CircleDot, Crown, Circle, Grid3x3, Type, Timer, Search, X, Lock, Bot, User, Pencil } from "lucide-react";
import GameScreen from "./components/GameScreen.jsx";
import NicknamePrompt from "./components/NicknamePrompt.jsx";
import { useProfileName } from "./hooks/useProfileName.js";
import { PAPER, INK, GOLD, FELT, TERRACOTTA, GAME_ACCENTS, fontBrand, fontDisplay, fontFun, fontBody } from "./theme.js";

const SHELVES = [
  {
    label: "Dés & cartes",
    games: [
      { id: "yams", name: "Yam's", desc: "ordi · salon", icon: Dices },
      { id: "belote", name: "Belote", desc: "ordi · salon", icon: Heart },
      { id: "tarot", name: "Tarot", desc: "ordi · salon", icon: Moon },
      { id: "rami", name: "Rami", desc: "ordi · salon", icon: Spade },
      { id: "president", name: "Président", desc: "ordi · salon", icon: Crown },
      { id: "uno", name: "Uno", desc: "ordi · salon", icon: Sparkles },
      { id: "skipbo", name: "Skip-Bo", desc: "ordi · salon", icon: Layers },
      { id: "skyjo", name: "Skyjo", desc: "ordi · salon", icon: Layers },
    ],
  },
  {
    label: "Plateau",
    games: [
      { id: "puissance4", name: "Puissance 4", desc: "ordi · salon", icon: Circle },
      { id: "morpion", name: "Morpion", desc: "ordi · salon", icon: Grid3x3 },
      { id: "dames", name: "Dames", desc: "ordi · salon", icon: CircleDot },
    ],
  },
  {
    label: "Ambiance",
    games: [
      { id: "timesup", name: "Time's Up", desc: "ordi · salon", icon: Timer },
      { id: "petitbac", name: "Petit Bac", desc: "ordi · salon", icon: Type },
    ],
  },
];

/** Hand-drawn string of festoon lights, like on the Carrelet poster. */
function Garland() {
  const bulbs = [8, 22, 36, 50, 64, 78, 92];
  return (
    <svg viewBox="0 0 100 14" preserveAspectRatio="none" style={{ width: "100%", maxWidth: 520, height: 46 }} aria-hidden>
      <path d="M0 2 Q 7 11 14 4 T 28 4 T 42 4 T 56 4 T 70 4 T 84 4 T 100 3" fill="none" stroke={TERRACOTTA} vectorEffect="non-scaling-stroke" style={{ strokeWidth: 1.5 }} />
      {bulbs.map((x, i) => (
        <g key={x}>
          <line x1={x} y1={i % 2 ? 6.2 : 6.9} x2={x} y2={i % 2 ? 7.4 : 8.2} stroke={TERRACOTTA} style={{ strokeWidth: 1.2 }} vectorEffect="non-scaling-stroke" />
          <ellipse cx={x} cy={i % 2 ? 9.1 : 9.9} rx="1.1" ry="1.5" fill={GOLD} stroke={TERRACOTTA} style={{ strokeWidth: 1 }} vectorEffect="non-scaling-stroke" />
        </g>
      ))}
    </svg>
  );
}

const EMOJI = {yams: "🎲", belote: "♥️", tarot: "🔮", rami: "🎴", president: "👑", uno: "🌈", skipbo: "🔢", skyjo: "🏔️", puissance4: "🔴", morpion: "❌", dames: "⚫", timesup: "⏱️", petitbac: "✏️"};

function GameCard({ g, delay, onSelect }) {
  const accent = GAME_ACCENTS[g.id] || TERRACOTTA;
  return (
    <button
      onClick={() => onSelect(g.id)}
      style={{
        background: accent,
        border: `3px solid ${INK}`,
        boxShadow: `0 6px 0 ${INK}`,
        animationDelay: `${delay}s`,
        borderRadius: 22,
        padding: "14px 8px 12px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        color: "#fff",
        minHeight: 128,
        justifyContent: "center",
      }}
      className="gs-enter active:translate-y-1 transition"
    >
      <span style={{ fontSize: 44, lineHeight: 1, filter: "drop-shadow(0 3px 0 rgba(0,0,0,.25))" }} aria-hidden>{EMOJI[g.id]}</span>
      <span style={{ ...fontDisplay, fontSize: 21, lineHeight: 1.1, textShadow: "0 2px 0 rgba(0,0,0,.25)" }}>{g.name}</span>
      <span style={{ ...fontBody, fontSize: 11, fontWeight: 700, background: "rgba(0,0,0,.22)", borderRadius: 99, padding: "2px 10px" }}>{g.desc}</span>
    </button>
  );
}

export default function Home({ onSelect }) {
  const [query, setQuery] = useState("");
  const [profileName, setProfileName] = useProfileName();
  const [editingName, setEditingName] = useState(false);

  const filteredShelves = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SHELVES;
    return SHELVES.map((shelf) => ({ ...shelf, games: shelf.games.filter((g) => g.name.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q)) })).filter((shelf) => shelf.games.length > 0);
  }, [query]);

  return (
    <GameScreen tone="cream">
      <div className="w-full max-w-3xl flex flex-col items-center gap-1 mb-5" style={{ marginTop: -8 }}>
        <Garland />
        <img src="/logo-carrelet.png" alt="Le Carrelet" width={92} height={92} style={{ borderRadius: "50%", border: `3px solid ${FELT}`, boxShadow: `0 6px 0 -2px ${TERRACOTTA}` }} className="-mt-1" />
        <h1 style={{ ...fontBrand, color: TERRACOTTA, fontSize: "clamp(34px, 10vw, 52px)", lineHeight: 1 }} className="text-center mt-2">
          LE CARRELET
        </h1>
        <p style={{ ...fontDisplay, color: FELT, fontSize: 18 }} className="text-center">
          Choisis un jeu et lance-toi ! 🎉
        </p>
        <p style={{ ...fontBody, color: "#6b5a43" }} className="text-xs text-center flex items-center gap-3 mt-1">
          <span className="flex items-center gap-1"><Bot size={13} /> contre l'ordi</span>
          <span className="flex items-center gap-1"><Lock size={12} /> en salon privé</span>
        </p>
        <button
          onClick={() => setEditingName(true)}
          style={{ background: profileName ? GOLD : FELT, color: profileName ? INK : PAPER, border: `2px solid ${INK}`, ...fontBody }}
          className="rounded-full px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 mt-2 active:scale-95 transition"
        >
          <User size={13} /> {profileName ? profileName : "Choisis ton pseudo"} <Pencil size={11} />
        </button>
      </div>

      <div style={{ background: PAPER, border: `2px solid ${FELT}` }} className="w-full max-w-md rounded-full flex items-center gap-2 px-4 py-2.5 mb-6">
        <Search size={16} color={FELT} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Chercher un jeu…"
          style={{ ...fontBody, color: INK, background: "transparent" }}
          className="flex-1 outline-none text-sm"
        />
        {query && (
          <button onClick={() => setQuery("")} aria-label="Effacer">
            <X size={16} color={FELT} />
          </button>
        )}
      </div>

      {filteredShelves.length === 0 && (
        <p style={{ ...fontBody, color: "#6b5a43" }} className="text-sm text-center mt-4">
          Aucun jeu ne correspond à "{query}".
        </p>
      )}

      <div className="w-full max-w-3xl flex flex-col gap-7">
        {filteredShelves.map((shelf, shelfIdx) => (
          <div key={shelf.label} className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span style={{ ...fontDisplay, color: FELT, fontSize: 20 }} className="whitespace-nowrap">
                {shelf.label}
              </span>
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
      <p style={{ ...fontFun, color: TERRACOTTA }} className="text-xs mt-8 mb-2 font-semibold text-center">Chaque moment trouve le Carrelet !</p>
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
