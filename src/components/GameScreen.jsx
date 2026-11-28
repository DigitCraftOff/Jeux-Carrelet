import React from "react";
import { FELT, FELT_DARK, CREAM, fontBody } from "../theme.js";

export default function GameScreen({ children, tone = "green" }) {
  const cream = tone === "cream";
  return (
    <div
      style={{
        background: cream ? CREAM : `radial-gradient(ellipse at top, ${FELT} 0%, ${FELT_DARK} 100%)`,
        backgroundImage: cream ? "radial-gradient(circle at 1px 1px, rgba(168,69,42,0.07) 1px, transparent 0)" : `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.05) 1px, transparent 0), radial-gradient(ellipse at top, ${FELT} 0%, ${FELT_DARK} 100%)`,
        backgroundSize: "24px 24px, 100% 100%",
        minHeight: "100vh",
        ...fontBody,
        paddingTop: "max(1.5rem, env(safe-area-inset-top))",
        paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
        paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
        paddingRight: "max(0.75rem, env(safe-area-inset-right))",
      }}
      className="w-full flex flex-col items-center"
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Mono:wght@400;700&family=Inter:wght@400;500;600;700&family=Fredoka:wght@500;600;700&family=Rowdies:wght@400;700&display=swap');
        input[type=number]::-webkit-inner-spin-button, input[type=number]::-webkit-outer-spin-button { opacity: 1; }
        * { -webkit-tap-highlight-color: transparent; }
        button { touch-action: manipulation; transition: transform 0.12s ease, filter 0.12s ease, opacity 0.12s ease; }
        button:not(:disabled):active { filter: brightness(0.9); }
        .card-shadow { box-shadow: 0 24px 48px -16px rgba(6,28,20,0.55), 0 10px 20px -10px rgba(6,28,20,0.35); }
        .overflow-x-auto { -webkit-overflow-scrolling: touch; scrollbar-width: thin; scrollbar-color: #d9a441 transparent; }
        .overflow-x-auto::-webkit-scrollbar { height: 6px; }
        .overflow-x-auto::-webkit-scrollbar-thumb { background: #d9a441; border-radius: 3px; }
        .overflow-x-auto::-webkit-scrollbar-track { background: transparent; }
        @keyframes gs-fade-up { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .gs-enter { animation: gs-fade-up 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
      `}</style>
      <div className="gs-enter w-full flex flex-col items-center">{children}</div>
    </div>
  );
}
