import React, { useState, useCallback, useRef } from "react";
import { CheckCircle2 } from "lucide-react";
import { FELT, PAPER, GOLD, fontBody } from "../theme.js";

export function useToast() {
  const [message, setMessage] = useState(null);
  const timerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setMessage(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setMessage(null), 1800);
  }, []);

  const ToastNode = message ? (
    <div
      style={{
        position: "fixed",
        bottom: "max(20px, env(safe-area-inset-bottom))",
        left: "50%",
        transform: "translateX(-50%)",
        background: FELT,
        color: PAPER,
        ...fontBody,
        zIndex: 50,
      }}
      className="rounded-full px-4 py-2.5 text-sm font-medium shadow-2xl flex items-center gap-2 toast-pop"
    >
      <style>{`
        @keyframes toast-pop { 0% { opacity: 0; transform: translate(-50%, 8px) scale(0.95); } 100% { opacity: 1; transform: translate(-50%, 0) scale(1); } }
        .toast-pop { animation: toast-pop 0.2s ease both; }
      `}</style>
      <CheckCircle2 size={16} color={GOLD} />
      {message}
    </div>
  ) : null;

  return { showToast, ToastNode };
}
