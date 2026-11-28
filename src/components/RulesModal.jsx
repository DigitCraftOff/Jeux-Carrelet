import React from "react";
import { X, BookOpen } from "lucide-react";
import { INK, PAPER, PAPER_LINE, FELT, GOLD, fontDisplay, fontBody } from "../theme.js";

export function RulesButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      style={{ background: "transparent", border: `1.5px solid ${PAPER}`, color: PAPER }}
      className="rounded-full w-10 h-10 flex items-center justify-center shrink-0 active:scale-90 transition"
      aria-label="Voir les règles"
      title="Règles du jeu"
    >
      <BookOpen size={18} />
    </button>
  );
}

export default function RulesModal({ title, sections, onClose }) {
  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(10,46,33,0.55)", zIndex: 100 }}
      className="flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <style>{`@keyframes rules-slide-up { from { transform: translateY(24px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: PAPER, color: INK, maxHeight: "85vh", animation: "rules-slide-up 0.25s ease both" }}
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col"
      >
        <div style={{ background: FELT, color: PAPER }} className="flex items-center justify-between px-4 py-3 shrink-0">
          <div className="flex items-center gap-2">
            <BookOpen size={18} color={GOLD} />
            <h2 style={{ ...fontDisplay, fontSize: 22 }}>{title} — règles</h2>
          </div>
          <button onClick={onClose} className="rounded-full w-8 h-8 flex items-center justify-center active:scale-90 transition" style={{ background: "rgba(250,245,230,0.15)" }} aria-label="Fermer">
            <X size={16} color={PAPER} />
          </button>
        </div>
        <div className="overflow-y-auto px-4 py-4 flex flex-col gap-4" style={{ WebkitOverflowScrolling: "touch" }}>
          {sections.map((sec, i) => (
            <div key={i}>
              {sec.heading && (
                <h3 style={{ ...fontBody, fontWeight: 700, color: "#6b6250" }} className="text-xs uppercase tracking-wide mb-1.5">
                  {sec.heading}
                </h3>
              )}
              <ul className="flex flex-col gap-1.5">
                {sec.items.map((it, j) => (
                  <li key={j} style={{ ...fontBody, borderBottom: j < sec.items.length - 1 ? `1px solid ${PAPER_LINE}` : "none" }} className="text-sm pb-1.5 leading-snug">
                    {it}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
