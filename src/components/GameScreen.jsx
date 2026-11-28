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
        @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@500;600;700;800&family=Rowdies:wght@400;700&family=Space+Mono:wght@400;700&display=swap');
        input[type=number]::-webkit-inner-spin-button, input[type=number]::-webkit-outer-spin-button { opacity: 1; }
        * { -webkit-tap-highlight-color: transparent; }
        button { touch-action: manipulation; transition: transform 0.12s ease, filter 0.12s ease, opacity 0.12s ease; }
        button:not(:disabled):active { filter: brightness(0.9); }
        .card-shadow { border: 3px solid #2a2118; box-shadow: 0 7px 0 #102a20, 0 18px 30px -10px rgba(6,28,20,0.5); border-radius: 22px !important; }
        button.rounded-xl, button.rounded-2xl, button.rounded-full, button.rounded-lg { box-shadow: 0 4px 0 rgba(42,33,24,0.28); font-weight: 700; }
        button.rounded-xl:not(:disabled):active, button.rounded-2xl:not(:disabled):active, button.rounded-full:not(:disabled):active, button.rounded-lg:not(:disabled):active { transform: translateY(3px); box-shadow: 0 1px 0 rgba(42,33,24,0.28); }
        button:disabled { cursor: not-allowed; }
        input { font-family: 'Nunito', sans-serif; }
        .overflow-x-auto { -webkit-overflow-scrolling: touch; scrollbar-width: thin; scrollbar-color: #d9a441 transparent; }
        .overflow-x-auto::-webkit-scrollbar { height: 6px; }
        .overflow-x-auto::-webkit-scrollbar-thumb { background: #d9a441; border-radius: 3px; }
        .overflow-x-auto::-webkit-scrollbar-track { background: transparent; }
        @keyframes gs-fade-up { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .gs-enter { animation: gs-fade-up 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
      `}</style>
      {!cream && (
        <>
          <img src="/illus/chef.png" alt="" style={{ position: "fixed", left: 6, bottom: 0, height: 150, opacity: 0.09, filter: "brightness(0) invert(1)", pointerEvents: "none" }} />
          <img src="/illus/serveur.png" alt="" style={{ position: "fixed", right: 6, bottom: 0, height: 150, opacity: 0.09, filter: "brightness(0) invert(1)", pointerEvents: "none" }} />
        </>
      )}
      <div className="gs-enter w-full flex flex-col items-center" style={{ position: "relative", zIndex: 1 }}>{children}</div>
    </div>
  );
}
