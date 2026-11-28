import React from "react";
import { GOLD, fontDisplay } from "../theme.js";

/**
 * One playing card, shared by every card game so they all look alike:
 * ivory face, rank in the corner, big suit in the middle, a chunky shadow.
 */
export default function CardFace({ label, symbol, color = "#2a2118", tone = "normal", small, size, selected, disabled, onClick, w: wProp }) {
  const w = wProp || (size === "small" || small ? 40 : 56);
  const h = Math.round(w * 1.45);
  const trump = tone === "trump";
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      style={{
        width: w,
        height: h,
        borderRadius: Math.round(w * 0.2),
        background: trump ? "linear-gradient(165deg,#f6edff,#e3d6f5)" : "linear-gradient(165deg,#fffdf7,#f3ead3)",
        border: selected ? `3px solid ${GOLD}` : "2px solid #2a2118",
        boxShadow: selected ? `0 9px 0 rgba(42,33,24,.35), 0 0 0 3px rgba(217,164,65,.45)` : "0 3px 0 rgba(42,33,24,.4)",
        color,
        opacity: onClick && disabled ? 0.5 : 1,
        filter: onClick && disabled ? "saturate(.6)" : "none",
        transform: selected ? "translateY(-10px)" : "none",
        transition: "transform .12s, box-shadow .12s",
        position: "relative",
        flexShrink: 0,
        padding: 0,
      }}
      className="active:scale-95"
    >
      <span style={{ ...fontDisplay, position: "absolute", top: 3, left: 5, fontSize: Math.round(w * 0.3), lineHeight: 1, fontWeight: 700 }}>{label}</span>
      <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: Math.round(w * 0.62), lineHeight: 1, paddingTop: Math.round(w * 0.14) }}>{symbol}</span>
    </Tag>
  );
}
