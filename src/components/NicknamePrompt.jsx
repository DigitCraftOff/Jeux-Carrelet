import React, { useState } from "react";
import { User } from "lucide-react";
import { INK, PAPER, PAPER_LINE, FELT, RED, fontDisplay, fontBody } from "../theme.js";

export default function NicknamePrompt({ onReady, initial = "", subtitle, onSkip }) {
  const [name, setName] = useState(initial);
  const clean = name.replace(/\s+/g, " ").trim();
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-4 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <User size={22} color={PAPER} />
      </div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu t'appeler ?</p>
      {subtitle && <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">{subtitle}</p>}
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onReady(clean || "Joueur")}
        placeholder="Ton pseudo"
        maxLength={14}
        autoFocus
        style={{ ...fontBody, border: `2px solid ${PAPER_LINE}`, borderRadius: 10, padding: "10px 14px", fontSize: 16, width: "100%" }}
        className="outline-none text-center"
      />
      <button onClick={() => onReady(clean || "Joueur")} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
        Continuer
      </button>
      {onSkip && (
        <button onClick={onSkip} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs underline">
          Plus tard
        </button>
      )}
    </div>
  );
}
