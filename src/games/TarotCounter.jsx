import React, { useState, useMemo } from "react";
import { Moon, Plus, Trophy, Crown } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import PlayerSetup from "../components/PlayerSetup.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useToast } from "../components/Toast.jsx";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono, GAME_ACCENTS} from "../theme.js";
import { RULES } from "../rulesContent.js";

const CONTRACTS = [
  { id: "petite", label: "Petite", mult: 1 },
  { id: "garde", label: "Garde", mult: 2 },
  { id: "gardeSans", label: "Garde sans", mult: 4 },
  { id: "gardeContre", label: "Garde contre", mult: 6 },
];

const TARGET_BY_OUDLERS = { 0: 56, 1: 51, 2: 41, 3: 36 };

const CHELEM_OPTIONS = [
  { id: "none", label: "Pas de chelem", bonus: 0 },
  { id: "annonceReussi", label: "Chelem annoncé réussi", bonus: 400 },
  { id: "nonAnnonceReussi", label: "Chelem réussi (non annoncé)", bonus: 200 },
  { id: "annonceRate", label: "Chelem annoncé raté", bonus: -200 },
];

function computeRound({ players, preneur, partner, contract, oudlers, pointsFaits }) {
  const target = TARGET_BY_OUDLERS[oudlers];
  const diff = pointsFaits - target;
  const success = diff >= 0;
  const base = Math.abs(diff) + 25;
  const mult = CONTRACTS.find((c) => c.id === contract)?.mult ?? 1;
  let signed = (success ? 1 : -1) * base * mult;
  return { target, success, signed };
}

function Play({ players }) {
  const [rounds, setRounds] = usePersistentState("tarot:rounds", []);
  const [preneur, setPreneur] = useState(players[0]);
  const [partner, setPartner] = useState("none");
  const [contract, setContract] = useState("garde");
  const [oudlers, setOudlers] = useState(1);
  const [pointsFaits, setPointsFaits] = useState("");
  const [chelem, setChelem] = useState("none");
  const { showToast, ToastNode } = useToast();

  const has5 = players.length === 5;

  const preview = useMemo(() => {
    const pf = Math.max(0, Math.min(91, Number(pointsFaits || 0)));
    const r = computeRound({ players, preneur, partner, contract, oudlers, pointsFaits: pf });
    const chelemBonus = CHELEM_OPTIONS.find((c) => c.id === chelem)?.bonus ?? 0;
    return { ...r, signed: r.signed + chelemBonus };
  }, [players, preneur, partner, contract, oudlers, pointsFaits, chelem]);

  const totals = useMemo(() => {
    const t = Object.fromEntries(players.map((p) => [p, 0]));
    rounds.forEach((r) => players.forEach((p) => (t[p] += r.deltas[p] ?? 0)));
    return t;
  }, [rounds, players]);

  function addRound() {
    const hasPartner = has5 && partner !== "none" && partner !== preneur;
    const defenders = players.filter((p) => p !== preneur && p !== (hasPartner ? partner : null));
    const deltas = {};
    if (hasPartner) {
      deltas[preneur] = Math.round((preview.signed * 2) / 3);
      deltas[partner] = Math.round(preview.signed / 3);
    } else {
      deltas[preneur] = preview.signed;
    }
    defenders.forEach((d) => {
      deltas[d] = Math.round(-preview.signed / defenders.length);
    });
    setRounds((prev) => [...prev, { preneur, partner: hasPartner ? partner : null, contract, oudlers, pointsFaits: Number(pointsFaits || 0), deltas }]);
    setPointsFaits("");
    setChelem("none");
    showToast(`Donne ${rounds.length + 1} enregistrée`);
  }

  const maxTotal = Math.max(...Object.values(totals));

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-3xl rounded-2xl card-shadow p-4 flex flex-col gap-4">
      {ToastNode}
      <div className="overflow-x-auto">
        <table className="w-full" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
          <thead>
            <tr>
              {players.map((p) => {
                const isLeader = totals[p] === maxTotal;
                return (
                  <th key={p} style={{ background: FELT, color: PAPER, ...fontDisplay, fontSize: 15, minWidth: 80 }} className="px-2 py-2 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {isLeader && <Crown size={12} color={GOLD} />}
                      <span className="truncate" style={{ maxWidth: 70, display: "inline-block" }}>{p}</span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <tr>
              {players.map((p) => (
                <td key={p} style={{ ...fontMono, fontSize: 18, fontWeight: 700, background: PAPER_ALT, color: totals[p] < 0 ? RED : INK }} className="text-center py-2">
                  {totals[p]}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {rounds.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
            <tbody>
              {rounds.map((r, i) => (
                <tr key={i} style={{ background: i % 2 === 0 ? PAPER : PAPER_ALT }}>
                  <td style={{ ...fontMono, color: "#9a9080" }} className="px-2 py-1">#{i + 1}</td>
                  <td style={fontBody} className="px-2 py-1">
                    {r.preneur} · {CONTRACTS.find((c) => c.id === r.contract)?.label} · {r.pointsFaits}pts
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ borderTop: `2px dashed ${PAPER_LINE}` }} className="pt-3 flex flex-col gap-3">
        <p style={{ ...fontBody, fontWeight: 600 }} className="text-sm">Nouvelle donne</p>

        <div className="flex flex-col gap-1">
          <span style={fontBody} className="text-xs opacity-70">Preneur</span>
          <div className="flex flex-wrap gap-2">
            {players.map((p) => (
              <button key={p} onClick={() => setPreneur(p)} style={{ background: preneur === p ? FELT : PAPER_LINE, color: preneur === p ? PAPER : INK, ...fontBody }} className="rounded-full px-3 py-1.5 text-sm">
                {p}
              </button>
            ))}
          </div>
        </div>

        {has5 && (
          <div className="flex flex-col gap-1">
            <span style={fontBody} className="text-xs opacity-70">Partenaire appelé</span>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setPartner("none")} style={{ background: partner === "none" ? FELT : PAPER_LINE, color: partner === "none" ? PAPER : INK, ...fontBody }} className="rounded-full px-3 py-1.5 text-sm">
                Seul (roi au chien / à soi)
              </button>
              {players.filter((p) => p !== preneur).map((p) => (
                <button key={p} onClick={() => setPartner(p)} style={{ background: partner === p ? FELT : PAPER_LINE, color: partner === p ? PAPER : INK, ...fontBody }} className="rounded-full px-3 py-1.5 text-sm">
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-1">
          <span style={fontBody} className="text-xs opacity-70">Contrat</span>
          <div className="flex flex-wrap gap-2">
            {CONTRACTS.map((c) => (
              <button key={c.id} onClick={() => setContract(c.id)} style={{ background: contract === c.id ? FELT : PAPER_LINE, color: contract === c.id ? PAPER : INK, ...fontBody }} className="rounded-lg px-3 py-1.5 text-sm">
                {c.label} (×{c.mult})
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span style={fontBody} className="text-xs opacity-70">Nombre de bouts du preneur</span>
          <div className="flex gap-2">
            {[0, 1, 2, 3].map((n) => (
              <button key={n} onClick={() => setOudlers(n)} style={{ background: oudlers === n ? FELT : PAPER_LINE, color: oudlers === n ? PAPER : INK, ...fontMono }} className="rounded-lg px-3 py-1.5 text-sm flex-1">
                {n}
              </button>
            ))}
          </div>
        </div>

        <label className="flex flex-col gap-1">
          <span style={fontBody} className="text-xs opacity-70">Points faits par le preneur (sur 91) — seuil requis : {preview.target}</span>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            max="91"
            value={pointsFaits}
            onChange={(e) => setPointsFaits(e.target.value)}
            placeholder="0"
            style={{ ...fontMono, fontSize: 16, borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent" }}
            className="w-24 text-center outline-none py-1"
          />
        </label>

        <div className="flex flex-col gap-1">
          <span style={fontBody} className="text-xs opacity-70">Chelem</span>
          <select
            value={chelem}
            onChange={(e) => setChelem(e.target.value)}
            style={{ ...fontBody, fontSize: 16, borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent" }}
            className="py-1.5 outline-none"
          >
            {CHELEM_OPTIONS.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>

        <div style={{ background: preview.success ? "#e3f2e3" : "#fbe4e4", color: preview.success ? GREEN_OK : RED }} className="rounded-lg p-2 text-sm text-center">
          <span style={fontBody}>
            {preview.success ? "Contrat réussi" : "Contrat chuté"} · score preneur : {preview.signed > 0 ? "+" : ""}{preview.signed}
          </span>
        </div>

        <button onClick={addRound} style={{ background: RED, color: PAPER, ...fontBody }} className="self-start rounded-xl px-4 py-2 font-semibold flex items-center gap-2">
          <Plus size={16} /> Valider la donne
        </button>
      </div>
    </div>
  );
}

export default function TarotCounter({ onBack }) {
  const [stage, setStage] = usePersistentState("tarot:stage", "setup");
  const [players, setPlayers] = usePersistentState("tarot:players", []);

  const effectiveStage = players.length === 0 && stage !== "setup" ? "setup" : stage;
  const [resetKey, setResetKey] = usePersistentState("tarot:resetKey", 0);

  return (
    <GameScreen>
      <GameHeader
        accent={GAME_ACCENTS.tarot}
        rules={RULES.tarot}
        title="Tarot"
        icon={<Moon size={22} color={PAPER} />}
        onBack={onBack}
        showResetControls={effectiveStage === "play"}
        onClearScores={() => {
          localStorage.removeItem("tarot:rounds");
          setResetKey((k) => k + 1);
        }}
        onNewSetup={() => {
          localStorage.removeItem("tarot:rounds");
          setStage("setup");
          setPlayers([]);
        }}
      />
      {effectiveStage === "setup" && (
        <PlayerSetup
          title="Combien de joueurs ?"
          min={3}
          max={5}
          defaultCount={4}
          startLabel="Commencer la partie"
          onReady={(names) => {
            setPlayers(names);
            setStage("play");
          }}
        />
      )}
      {effectiveStage === "play" && <Play key={resetKey} players={players} />}
    </GameScreen>
  );
}
