import React, { useState } from "react";
import { ArrowLeft, RotateCcw, Eraser } from "lucide-react";
import { PAPER, INK, PAPER_LINE, RED, fontDisplay, fontBody } from "../theme.js";
import RulesModal, { RulesButton } from "./RulesModal.jsx";

const TITLE_EMOJI = { "Yam's": "🎲", "Belote": "♥️", "Tarot": "🔮", "Rami": "🎴", "Président": "👑", "Uno": "🌈", "Skip-Bo": "🔢", "Skyjo": "🏔️", "Puissance 4": "🔴", "Morpion": "❌", "Dames": "⚫", "Time's Up": "⏱️", "Petit Bac": "✏️" };

export default function GameHeader({ title, icon, accent, onBack, onClearScores, onNewSetup, showResetControls, singleAction, rules }) {
  const [confirming, setConfirming] = useState(null); // null | 'scores' | 'new'
  const [showRules, setShowRules] = useState(false);

  return (
    <div className="w-full max-w-3xl mb-5">
      <div className="flex flex-wrap items-center justify-between gap-y-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onBack}
            style={{ background: "transparent", border: `1.5px solid ${PAPER}`, color: PAPER }}
            className="rounded-full w-10 h-10 flex items-center justify-center shrink-0 active:scale-90 transition"
            aria-label="Retour à l'accueil"
          >
            <ArrowLeft size={18} />
          </button>
          {accent ? (
            <div style={{ background: accent, border: `2.5px solid ${PAPER}`, fontSize: 20 }} className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-inner">
              {TITLE_EMOJI[title] || icon}
            </div>
          ) : (
            icon
          )}
          <h1 style={{ ...fontDisplay, color: PAPER, fontSize: "clamp(20px, 5.5vw, 30px)", lineHeight: 1 }} className="whitespace-nowrap">
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {rules && <RulesButton onClick={() => setShowRules(true)} />}
          {showResetControls && singleAction && (
            <button
              onClick={() => setConfirming(confirming === "new" ? null : "new")}
              style={{ background: "transparent", border: `1.5px solid ${PAPER}`, color: PAPER }}
              className="rounded-full w-10 h-10 flex items-center justify-center active:scale-90 transition"
              aria-label="Retour à la configuration"
              title="Retour à la configuration"
            >
              <RotateCcw size={18} />
            </button>
          )}
          {showResetControls && !singleAction && (
            <>
              <button
                onClick={() => setConfirming(confirming === "scores" ? null : "scores")}
                style={{ background: "transparent", border: `1.5px solid ${PAPER}`, color: PAPER }}
                className="rounded-full w-10 h-10 flex items-center justify-center active:scale-90 transition"
                aria-label="Effacer les scores"
                title="Effacer les scores"
              >
                <Eraser size={18} />
              </button>
              <button
                onClick={() => setConfirming(confirming === "new" ? null : "new")}
                style={{ background: "transparent", border: `1.5px solid ${PAPER}`, color: PAPER }}
                className="rounded-full w-10 h-10 flex items-center justify-center active:scale-90 transition"
                aria-label="Nouvelle partie"
                title="Nouvelle partie"
              >
                <RotateCcw size={18} />
              </button>
            </>
          )}
        </div>
      </div>

      {showRules && rules && <RulesModal title={title} sections={rules} onClose={() => setShowRules(false)} />}

      {confirming && (
        <div style={{ background: PAPER, color: INK, ...fontBody }} className="w-full rounded-xl p-3 mt-3 flex flex-wrap items-center justify-between gap-2 shadow-lg">
          <span className="text-sm font-medium">
            {confirming === "scores" ? "Effacer les scores et recommencer avec les mêmes joueurs ?" : singleAction ? "Revenir à l'écran de configuration ? La partie en cours sera perdue." : "Repartir de zéro (nombre de joueurs et noms) ?"}
          </span>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => {
                confirming === "scores" ? onClearScores() : onNewSetup();
                setConfirming(null);
              }}
              style={{ background: RED, color: PAPER }}
              className="rounded-lg px-3 py-2 text-sm font-semibold active:scale-95 transition"
            >
              Oui
            </button>
            <button onClick={() => setConfirming(null)} style={{ background: PAPER_LINE, color: INK }} className="rounded-lg px-3 py-2 text-sm font-semibold active:scale-95 transition">
              Annuler
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
