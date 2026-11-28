import React, { useState } from "react";
import { Layers } from "lucide-react";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { INK, PAPER, PAPER_LINE, FELT, fontDisplay, fontBody } from "../theme.js";
import { initSkyjoState, skyjoReducer, aiSkyjoAction } from "./skyjoEngine.js";
import { TableView } from "./OnlineSkyjo.jsx";

const ALL_SEATS = ["A", "B", "C", "D"];

function PlayerCountPicker({ onPick }) {
  const [count, setCount] = useState(3);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <Layers size={22} color={PAPER} />
      </div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Combien de joueurs au total ?</p>
      <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">Toi, plus l'IA pour compléter la table.</p>
      <div className="flex gap-2">
        {[2, 3, 4].map((n) => (
          <button key={n} onClick={() => setCount(n)} style={{ background: count === n ? FELT : PAPER_LINE, color: count === n ? PAPER : INK, fontFamily: "'Space Mono', monospace" }} className="w-11 h-11 rounded-lg font-bold">
            {n}
          </button>
        ))}
      </div>
      <button onClick={() => onPick(count)} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
        Commencer
      </button>
    </div>
  );
}

export default function AiSkyjo() {
  const [playerCount, setPlayerCount] = usePersistentState("skyjo-ai:count", null);
  const [state, setState] = usePersistentState("skyjo-ai:state", null);

  function dispatch(msg) {
    setState((s) => skyjoReducer(s, msg));
  }

  React.useEffect(() => {
    if (!state) return;
    const aiSeats = state.seats.slice(1); // seat "A" is always the human
    const activeSeat = state.phase === "reveal" ? state.seats[state.revealIdx] : state.phase === "turn" ? state.seats[state.currentIdx] : null;
    if (activeSeat && aiSeats.includes(activeSeat)) {
      const t = setTimeout(() => {
        const action = aiSkyjoAction(state, activeSeat);
        if (action) dispatch(action);
      }, 550);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.phase, state?.revealIdx, state?.currentIdx, state?.subphase]);

  if (playerCount === null) {
    return (
      <PlayerCountPicker
        onPick={(n) => {
          setPlayerCount(n);
          setState(initSkyjoState(ALL_SEATS.slice(0, n)));
        }}
      />
    );
  }
  if (!state) return null;

  return <TableView state={state} dispatch={dispatch} mySeat="A" />;
}
