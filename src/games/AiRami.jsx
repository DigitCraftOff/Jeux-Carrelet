import React, { useState } from "react";
import { Spade } from "lucide-react";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { INK, PAPER, PAPER_LINE, FELT, fontDisplay, fontBody } from "../theme.js";
import { initRamiState, ramiReducer, aiRamiMove } from "./ramiEngine.js";
import { TableView } from "./OnlineRami.jsx";

const ALL_SEATS = ["A", "B", "C", "D"];

function PlayerCountPicker({ onPick }) {
  const [count, setCount] = useState(2);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <Spade size={22} color={PAPER} />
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

export default function AiRami() {
  const [playerCount, setPlayerCount] = usePersistentState("rami-ai:count", null);
  const [state, setState] = usePersistentState("rami-ai:state", null);

  function dispatch(msg) {
    setState((s) => ramiReducer(s, msg));
  }

  React.useEffect(() => {
    if (!state || state.roundOver) return;
    const aiSeats = state.seats.slice(1); // seat "A" is always the human
    if (aiSeats.includes(state.turn)) {
      const seat = state.turn;
      const t = setTimeout(() => {
        const msg = aiRamiMove(state, seat);
        dispatch(msg);
      }, 600);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.turn, state?.drawn, state?.roundOver]);

  if (playerCount === null) {
    return (
      <PlayerCountPicker
        onPick={(n) => {
          setPlayerCount(n);
          setState(initRamiState(ALL_SEATS.slice(0, n)));
        }}
      />
    );
  }
  if (!state) return null;

  return <TableView state={state} dispatch={dispatch} mySeat="A" />;
}
