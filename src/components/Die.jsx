import React from "react";
import { INK, PAPER } from "../theme.js";

const PIP_MAP = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export default function Die({ n, size = 26, held = false, onClick }) {
  const on = PIP_MAP[n] || [];
  return (
    <div
      onClick={onClick}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.22,
        background: held ? "#fff2c2" : PAPER,
        border: `1.5px solid ${INK}`,
        display: "grid",
        gridTemplateColumns: "repeat(3,1fr)",
        gridTemplateRows: "repeat(3,1fr)",
        padding: size * 0.14,
        boxShadow: held ? "0 0 0 2px #c9a227 inset" : "1px 1px 0 rgba(0,0,0,0.18)",
        flexShrink: 0,
        cursor: onClick ? "pointer" : "default",
        transition: "transform 0.15s ease",
      }}
    >
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          {on.includes(i) && (
            <div style={{ width: "62%", height: "62%", borderRadius: "50%", background: INK }} />
          )}
        </div>
      ))}
    </div>
  );
}
