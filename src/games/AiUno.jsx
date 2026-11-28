import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useProfileName } from "../hooks/useProfileName.js";
import { INK, PAPER, PAPER_LINE, FELT, fontDisplay, fontBody } from "../theme.js";
import NicknamePrompt from "../components/NicknamePrompt.jsx";
import { initUnoState, unoReducer, aiAct } from "./unoEngine.js";
import { TableView } from "./OnlineUno.jsx";

const ALL_SEATS = ["A", "B", "C", "D", "E"];
const BOT_NAMES = ["Robot Malin", "Bot Rusé", "IA Curieuse", "Bot Éclair"];

function SetupPicker({ onPick }) {
  const [count, setCount] = useState(3);
  const [stacking, setStacking] = useState(false);
  const [sevenZero, setSevenZero] = useState(false);
  const [unoCall, setUnoCall] = useState(false);
  const [brutal, setBrutal] = useState(false);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <Sparkles size={22} color={PAPER} />
      </div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Combien de joueurs au total ?</p>
      <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">Toi, plus l'IA pour compléter la table.</p>
      <div className="flex gap-2">
        {[2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => setCount(n)} style={{ background: count === n ? FELT : PAPER_LINE, color: count === n ? PAPER : INK, fontFamily: "'Space Mono', monospace" }} className="w-11 h-11 rounded-lg font-bold">
            {n}
          </button>
        ))}
      </div>
      <div className="w-full flex flex-col gap-2">
        <button onClick={() => setStacking((v) => !v)} style={{ background: stacking ? FELT : PAPER_LINE, color: stacking ? PAPER : INK }} className="w-full rounded-xl px-3 py-2.5 flex items-center justify-between text-left active:scale-95 transition">
          <span style={fontBody} className="text-xs font-semibold">Empilement (+2/+4 en chaîne)</span>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11 }}>{stacking ? "Activé" : "Désactivé"}</span>
        </button>
        <button onClick={() => setSevenZero((v) => !v)} style={{ background: sevenZero ? FELT : PAPER_LINE, color: sevenZero ? PAPER : INK }} className="w-full rounded-xl px-3 py-2.5 flex items-center justify-between text-left active:scale-95 transition">
          <span style={fontBody} className="text-xs font-semibold">Règle du 7-0</span>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11 }}>{sevenZero ? "Activé" : "Désactivé"}</span>
        </button>
        <button onClick={() => setBrutal((v) => !v)} style={{ background: brutal ? "#c62828" : PAPER_LINE, color: brutal ? PAPER : INK }} className="w-full rounded-xl px-3 py-2.5 flex items-center justify-between text-left active:scale-95 transition">
          <span style={fontBody} className="text-xs font-semibold">🔥 Mode ultra acharné</span>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11 }}>{brutal ? "Activé" : "Désactivé"}</span>
        </button>
        <button onClick={() => setUnoCall((v) => !v)} style={{ background: unoCall ? FELT : PAPER_LINE, color: unoCall ? PAPER : INK }} className="w-full rounded-xl px-3 py-2.5 flex items-center justify-between text-left active:scale-95 transition">
          <span style={fontBody} className="text-xs font-semibold">Dire « UNO » (sinon +2)</span>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11 }}>{unoCall ? "Activé" : "Désactivé"}</span>
        </button>
      </div>
      <button onClick={() => onPick(count, { stacking: stacking || brutal, sevenZero, unoCall, brutal })} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
        Commencer
      </button>
    </div>
  );
}

export default function AiUno() {
  const [playerCount, setPlayerCount] = usePersistentState("uno-ai:count", null);
  const [state, setState] = usePersistentState("uno-ai:state", null);
  const [myName, setMyName] = useProfileName();

  // A game saved before house rules existed won't have `rules`/`pendingStack` —
  // rather than resume a state shape older code never produced, start fresh.
  React.useEffect(() => {
    if (state && (state.rules === undefined || state.names === undefined || state.rules.brutal === undefined)) {
      setPlayerCount(null);
      setState(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function dispatch(msg) {
    setState((s) => unoReducer(s, msg));
  }

  React.useEffect(() => {
    if (!state || state.roundWinner || state.gameOver) return;
    const current = state.seats[state.currentIdx];
    // A bot acts if it's its turn, or (slowly, giving you time to say UNO) to catch you.
    const humanVulnerable = state.rules?.unoCall && state.unoVulnerable === "A";
    let actor = current !== "A" ? current : null;
    if (!actor && state.unoVulnerable && state.unoVulnerable !== "A") return;
    if (!actor) return;
    const t = setTimeout(() => {
      const msg = aiAct(state, actor);
      if (msg) dispatch(msg);
      else dispatch({ type: "draw", seat: actor });
    }, humanVulnerable ? 2200 : 700);
    return () => clearTimeout(t);
    // Depend on the whole state: in a 2-player game a skip/+2/+4 leaves currentIdx unchanged.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  if (!myName) return <NicknamePrompt onReady={setMyName} subtitle="Ton pseudo apparaîtra à côté de ceux des robots." />;
  if (playerCount === null) {
    return (
      <SetupPicker
        onPick={(n, rules) => {
          setPlayerCount(n);
          const names = { A: myName };
          ALL_SEATS.slice(1, n).forEach((s, i) => (names[s] = BOT_NAMES[i]));
          setState(initUnoState(ALL_SEATS.slice(0, n), rules, names));
        }}
      />
    );
  }
  if (!state) return null;

  return <TableView state={state} dispatch={dispatch} mySeat="A" />;
}
