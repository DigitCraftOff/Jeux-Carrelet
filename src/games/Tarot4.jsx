import React, { useState, useMemo, useEffect } from "react";
import CardFace from "../components/CardFace.jsx";
import { Moon, Trophy, RefreshCw } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import Confetti from "../components/Confetti.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { RULES } from "../rulesContent.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontBody, fontMono, GAME_ACCENTS } from "../theme.js";

const SUITS = ["♠", "♥", "♦", "♣"];
const SEAT_NAMES = ["Toi", "IA 1", "IA 2", "IA 3"];
const RANK_LABEL = { 11: "V", 12: "C", 13: "D", 14: "R" };
const TARGET_BY_OUDLERS = { 0: 56, 1: 51, 2: 41, 3: 36 };
const CONTRACTS = [
  { id: "petite", label: "Petite", mult: 1 },
  { id: "garde", label: "Garde", mult: 2 },
  { id: "gardeSans", label: "Garde sans", mult: 4 },
  { id: "gardeContre", label: "Garde contre", mult: 6 },
];

function buildDeck() {
  const deck = [];
  let id = 0;
  for (const suit of SUITS) for (let rank = 1; rank <= 14; rank++) deck.push({ id: id++, suit, rank });
  for (let rank = 1; rank <= 21; rank++) deck.push({ id: id++, suit: "atout", rank });
  deck.push({ id: id++, suit: "excuse", rank: 0 });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
function pointValue(card) {
  if (card.suit === "excuse") return 4.5;
  if (card.suit === "atout") return card.rank === 1 || card.rank === 21 ? 4.5 : 0.5;
  if (card.rank >= 11) return { 11: 1.5, 12: 2.5, 13: 3.5, 14: 4.5 }[card.rank];
  return 0.5;
}
function isBout(card) {
  return card.suit === "excuse" || (card.suit === "atout" && (card.rank === 1 || card.rank === 21));
}
function isRoyal(card) {
  return card.rank === 14 && card.suit !== "atout" && card.suit !== "excuse";
}
function trickWinner(trick) {
  const real = trick.filter((t) => t.card.suit !== "excuse");
  if (real.length === 0) return trick[0].seat;
  const ledSuit = real[0].card.suit;
  let best = real[0];
  for (let i = 1; i < real.length; i++) {
    const t = real[i];
    const tIsAtout = t.card.suit === "atout",
      bIsAtout = best.card.suit === "atout";
    if (tIsAtout && !bIsAtout) {
      best = t;
      continue;
    }
    if (!tIsAtout && bIsAtout) continue;
    if (tIsAtout && bIsAtout) {
      if (t.card.rank > best.card.rank) best = t;
      continue;
    }
    if (t.card.suit === ledSuit && best.card.suit === ledSuit) {
      if (t.card.rank > best.card.rank) best = t;
    } else if (t.card.suit === ledSuit && best.card.suit !== ledSuit) best = t;
  }
  return best.seat;
}
function legalCardsToPlay(hand, trick) {
  const excuse = hand.find((c) => c.suit === "excuse");
  const nonExcuseHand = hand.filter((c) => c.suit !== "excuse");
  const realTrick = trick.filter((t) => t.card.suit !== "excuse");
  if (realTrick.length === 0) return hand.slice();
  const ledSuit = realTrick[0].card.suit;
  const ownLed = nonExcuseHand.filter((c) => c.suit === ledSuit);
  let legal;
  if (ownLed.length > 0) {
    if (ledSuit === "atout") {
      const bestTrumpSoFar = realTrick.filter((t) => t.card.suit === "atout").reduce((b, t) => (!b || t.card.rank > b.card.rank ? t : b), null);
      const higher = ownLed.filter((c) => c.rank > bestTrumpSoFar.card.rank);
      legal = higher.length > 0 ? higher : ownLed;
    } else {
      legal = ownLed;
    }
  } else {
    const ownTrump = nonExcuseHand.filter((c) => c.suit === "atout");
    if (ownTrump.length === 0) {
      const safe = nonExcuseHand.filter((c) => !isBout(c) && !isRoyal(c));
      legal = safe.length > 0 ? safe : nonExcuseHand;
    } else {
      const trumpsInTrick = realTrick.filter((t) => t.card.suit === "atout");
      if (trumpsInTrick.length > 0) {
        const bestTrumpSoFar = trumpsInTrick.reduce((b, t) => (!b || t.card.rank > b.card.rank ? t : b), null);
        const higher = ownTrump.filter((c) => c.rank > bestTrumpSoFar.card.rank);
        legal = higher.length > 0 ? higher : ownTrump;
      } else {
        legal = ownTrump;
      }
    }
  }
  if (excuse) legal = [...legal, excuse];
  return legal;
}
function aiChooseCard(hand, trick) {
  const legal = legalCardsToPlay(hand, trick);
  const nonExcuseLegal = legal.filter((c) => c.suit !== "excuse");
  const pool = nonExcuseLegal.length > 0 ? nonExcuseLegal : legal;
  if (trick.length === 0) {
    return pool.reduce((min, c) => (pointValue(c) < pointValue(min) ? c : min), pool[0]);
  }
  const wouldWin = pool.filter((c) => trickWinner([...trick, { seat: -1, card: c }]) === -1);
  if (wouldWin.length > 0) return wouldWin.reduce((min, c) => (pointValue(c) < pointValue(min) ? c : min), wouldWin[0]);
  return pool.reduce((min, c) => (pointValue(c) < pointValue(min) ? c : min), pool[0]);
}
function suitLabel(c) {
  if (c.suit === "excuse") return "Excuse";
  if (c.suit === "atout") return String(c.rank);
  return RANK_LABEL[c.rank] || String(c.rank);
}

function Card({ c, onClick, disabled, small, selected }) {
  const isRed = c.suit === "♥" || c.suit === "♦";
  const isTrump = c.suit === "atout" || c.suit === "excuse";
  return <CardFace label={suitLabel(c)} symbol={c.suit === "excuse" ? "🃏" : c.suit === "atout" ? "★" : c.suit} color={isTrump ? "#6b4a8a" : isRed ? RED : INK} tone={isTrump ? "trump" : "normal"} small={small} selected={selected} onClick={onClick} disabled={disabled} />;
}

function freshDeal() {
  const deck = buildDeck();
  const chien = deck.splice(0, 6);
  const hands = { 0: deck.splice(0, 18), 1: deck.splice(0, 18), 2: deck.splice(0, 18), 3: deck.splice(0, 18) };
  return { hands, chien };
}

function Play() {
  const [dealer, setDealer] = usePersistentState("tarot4:dealer", 0);
  const [phase, setPhase] = useState("bidding"); // bidding | discard | playing | roundEnd
  const [deal, setDeal] = useState(freshDeal);
  const [biddingSeat, setBiddingSeat] = useState((dealer + 1) % 4);
  const [bestBid, setBestBid] = useState(null); // {seat, contract}
  const [bidsGiven, setBidsGiven] = useState(0);
  const [chienDiscard, setChienDiscard] = useState([]);
  const [selectedDiscard, setSelectedDiscard] = useState([]);
  const [trick, setTrick] = useState([]);
  const [turnSeat, setTurnSeat] = useState(null);
  const [captured, setCaptured] = useState({ 0: [], 1: [], 2: [], 3: [] });
  const [roundResult, setRoundResult] = useState(null);
  const [totals, setTotals] = usePersistentState("tarot4:totals", { 0: 0, 1: 0, 2: 0, 3: 0 });
  const [thinking, setThinking] = useState(false);
  const [message, setMessage] = useState("");

  const hands = deal.hands;

  function bidStrength(hand) {
    const oudlers = hand.filter(isBout).length;
    const trumps = hand.filter((c) => c.suit === "atout").length;
    const kings = hand.filter((c) => c.rank === 14).length;
    return oudlers * 12 + trumps * 3 + kings * 6;
  }

  useEffect(() => {
    if (phase !== "bidding" || biddingSeat === 0) return;
    setThinking(true);
    const t = setTimeout(() => {
      const strength = bidStrength(hands[biddingSeat]);
      let choice = null;
      if (strength >= 75) choice = "gardeContre";
      else if (strength >= 60) choice = "gardeSans";
      else if (strength >= 45) choice = "garde";
      else if (strength >= 25) choice = "petite";
      const currentMult = bestBid ? CONTRACTS.find((c) => c.id === bestBid.contract).mult : 0;
      const choiceMult = choice ? CONTRACTS.find((c) => c.id === choice).mult : 0;
      const nextBids = bidsGiven + 1;
      if (choice && choiceMult > currentMult) setBestBid({ seat: biddingSeat, contract: choice });
      if (nextBids >= 4) {
        finalizeBidding(choiceMult > currentMult ? { seat: biddingSeat, contract: choice } : bestBid);
      } else {
        setBidsGiven(nextBids);
        setBiddingSeat((s) => (s + 1) % 4);
      }
      setThinking(false);
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, biddingSeat]);

  function finalizeBidding(winning) {
    const final = winning || { seat: (dealer + 4) % 4, contract: "petite" };
    setBestBid(final);
    if (final.contract === "gardeSans" || final.contract === "gardeContre") {
      // Chien stays face-down and untouched; scoring handles its points at round end.
      setPhase("playing");
      setTurnSeat((dealer + 1) % 4);
      return;
    }
    if (final.seat === 0) {
      setPhase("discard");
    } else {
      // AI preneur: auto pick up chien and discard non-bouts silently
      const combined = [...hands[final.seat], ...deal.chien];
      const nonBouts = combined.filter((c) => !isBout(c));
      const sorted = nonBouts.sort((a, b) => pointValue(a) - pointValue(b));
      const discard = sorted.slice(0, 6);
      const newHand = combined.filter((c) => !discard.includes(c));
      setDeal((d) => ({ ...d, hands: { ...d.hands, [final.seat]: newHand } }));
      setChienDiscard(discard);
      setCaptured((c) => ({ ...c, [final.seat]: [...c[final.seat], ...discard] }));
      setPhase("playing");
      setTurnSeat((dealer + 1) % 4);
    }
  }

  function humanBid(contract) {
    const currentMult = bestBid ? CONTRACTS.find((c) => c.id === bestBid.contract).mult : 0;
    const choiceMult = contract ? CONTRACTS.find((c) => c.id === contract).mult : 0;
    const newBest = contract && choiceMult > currentMult ? { seat: 0, contract } : bestBid;
    const nextBids = bidsGiven + 1;
    if (nextBids >= 4) finalizeBidding(newBest);
    else {
      setBestBid(newBest);
      setBidsGiven(nextBids);
      setBiddingSeat((s) => (s + 1) % 4);
    }
  }

  const humanHandWithChien = phase === "discard" ? [...hands[0], ...deal.chien] : hands[0];

  function toggleDiscardCard(id) {
    setSelectedDiscard((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < 6 ? [...s, id] : s));
  }

  function confirmDiscard() {
    const cards = humanHandWithChien.filter((c) => selectedDiscard.includes(c.id));
    if (cards.length !== 6) {
      setMessage("Sélectionne exactement 6 cartes.");
      return;
    }
    if (cards.some(isBout)) {
      setMessage("Tu ne peux pas défausser un bout (Excuse, Petit ou 21 d'atout).");
      return;
    }
    const newHand = humanHandWithChien.filter((c) => !selectedDiscard.includes(c.id));
    setDeal((d) => ({ ...d, hands: { ...d.hands, 0: newHand } }));
    setCaptured((c) => ({ ...c, 0: [...c[0], ...cards] }));
    setChienDiscard(cards);
    setSelectedDiscard([]);
    setMessage("");
    setPhase("playing");
    setTurnSeat((dealer + 1) % 4);
  }

  const legalForHuman = useMemo(() => {
    if (phase !== "playing" || turnSeat !== 0) return [];
    return legalCardsToPlay(hands[0], trick);
  }, [phase, turnSeat, hands, trick]);

  function playCard(seat, card) {
    const newHands = { ...hands, [seat]: hands[seat].filter((c) => c.id !== card.id) };
    setDeal((d) => ({ ...d, hands: newHands }));
    const newTrick = [...trick, { seat, card }];
    setTrick(newTrick);
    if (newTrick.length === 4) {
      const winner = trickWinner(newTrick);
      setTimeout(() => {
        setCaptured((c) => {
          const updated = { ...c, [winner]: [...c[winner], ...newTrick.map((t) => t.card)] };
          if (Object.values(newHands).every((h) => h.length === 0)) finishRound(updated);
          return updated;
        });
        setTrick([]);
        if (!Object.values(newHands).every((h) => h.length === 0)) setTurnSeat(winner);
      }, 900);
    } else {
      setTurnSeat((seat + 1) % 4);
    }
  }

  useEffect(() => {
    if (phase !== "playing" || turnSeat === 0 || turnSeat === null || trick.length === 4) return;
    setThinking(true);
    const t = setTimeout(() => {
      const card = aiChooseCard(hands[turnSeat], trick);
      playCard(turnSeat, card);
      setThinking(false);
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, turnSeat, trick.length]);

  function finishRound(finalCaptured) {
    const preneurSeat = bestBid.seat;
    const chienCountsForPreneur = bestBid.contract === "gardeSans";
    const chienPts = chienCountsForPreneur ? deal.chien.reduce((s, c) => s + pointValue(c), 0) : 0;
    const chienOudlers = chienCountsForPreneur ? deal.chien.filter(isBout).length : 0;
    const preneurPts = finalCaptured[preneurSeat].reduce((s, c) => s + pointValue(c), 0) + chienPts;
    const oudlersCount = finalCaptured[preneurSeat].filter(isBout).length + chienOudlers;
    const target = TARGET_BY_OUDLERS[oudlersCount];
    const diff = preneurPts - target;
    const success = diff >= 0;
    const base = Math.abs(diff) + 25;
    const mult = CONTRACTS.find((c) => c.id === bestBid.contract).mult;
    const defenders = [0, 1, 2, 3].filter((s) => s !== preneurSeat);
    // Chelem: the preneur alone won every one of the 18 tricks (defenders never receive chien cards,
    // so an empty defender pile here can only mean they captured zero tricks). Not announced in advance,
    // so this always awards the "réussi non annoncé" tier (+200), never the higher announced bonus.
    const chelem = defenders.every((d) => finalCaptured[d].length === 0);
    let signed = (success ? 1 : -1) * base * mult;
    if (chelem) signed += 200;
    const deltas = { [preneurSeat]: Math.round(signed) };
    defenders.forEach((d) => (deltas[d] = Math.round(-signed / 3)));
    setTotals((t) => {
      const nt = { ...t };
      [0, 1, 2, 3].forEach((s) => (nt[s] += deltas[s]));
      return nt;
    });
    setRoundResult({ preneurSeat, preneurPts, target, success, deltas, chelem });
    setPhase("roundEnd");
  }

  function startNextRound() {
    const newDealer = (dealer + 1) % 4;
    setDealer(newDealer);
    setDeal(freshDeal());
    setPhase("bidding");
    setBiddingSeat((newDealer + 1) % 4);
    setBestBid(null);
    setBidsGiven(0);
    setChienDiscard([]);
    setSelectedDiscard([]);
    setTrick([]);
    setTurnSeat(null);
    setCaptured({ 0: [], 1: [], 2: [], 3: [] });
    setRoundResult(null);
    setMessage("");
  }
  function restartGame() {
    setTotals({ 0: 0, 1: 0, 2: 0, 3: 0 });
    startNextRound();
  }

  const maxTotal = Math.max(...Object.values(totals));
  const leaderSeat = [0, 1, 2, 3].find((s) => totals[s] === maxTotal);

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-2xl rounded-2xl card-shadow p-4 flex flex-col gap-3">
      <div className="flex flex-wrap gap-2 justify-center">
        {SEAT_NAMES.map((n, s) => (
          <span key={s} style={{ background: totals[s] === maxTotal ? FELT : PAPER_LINE, color: totals[s] === maxTotal ? PAPER : INK, ...fontMono }} className="rounded-full px-2 py-1 text-xs">
            {n}: {totals[s]}
          </span>
        ))}
      </div>

      {phase === "bidding" && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2">
          <span style={fontBody} className="text-sm text-center">
            {thinking ? `${SEAT_NAMES[biddingSeat]} réfléchit…` : biddingSeat === 0 ? "À toi d'enchérir" : ""}
          </span>
          {bestBid && (
            <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">
              Meilleure enchère : {CONTRACTS.find((c) => c.id === bestBid.contract).label} ({SEAT_NAMES[bestBid.seat]})
            </span>
          )}
          {biddingSeat === 0 && !thinking && (
            <div className="flex flex-wrap gap-2 justify-center">
              {CONTRACTS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => humanBid(c.id)}
                  disabled={bestBid && CONTRACTS.find((x) => x.id === bestBid.contract).mult >= c.mult}
                  style={{ background: FELT, color: PAPER, ...fontBody, opacity: bestBid && CONTRACTS.find((x) => x.id === bestBid.contract).mult >= c.mult ? 0.4 : 1 }}
                  className="rounded-lg px-4 py-2 text-sm font-semibold"
                >
                  {c.label}
                </button>
              ))}
              <button onClick={() => humanBid(null)} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="rounded-lg px-4 py-2 text-sm font-semibold">
                Passer
              </button>
            </div>
          )}
          <div style={{ background: "linear-gradient(180deg,#9a7747,#6b4f2d)", border: "3px solid #3f2d17", borderRadius: 14, boxShadow: "inset 0 4px 8px rgba(0,0,0,.4)" }} className="flex flex-wrap gap-1.5 justify-center p-3 pt-4">
            {hands[0].map((c) => (
              <Card key={c.id} c={c} small disabled />
            ))}
          </div>
        </div>
      )}

      {phase === "discard" && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2">
          <span style={fontBody} className="text-sm text-center">
            Tu prends le chien ! Choisis 6 cartes à défausser (sans bout)
          </span>
          {message && <span style={{ color: RED, ...fontBody }} className="text-xs">{message}</span>}
          <div className="flex flex-wrap gap-1 justify-center">
            {humanHandWithChien.map((c) => (
              <Card key={c.id} c={c} small onClick={() => toggleDiscardCard(c.id)} disabled={false} />
            ))}
          </div>
          <span style={fontBody} className="text-xs">{selectedDiscard.length} / 6 sélectionnées</span>
          <button onClick={confirmDiscard} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-lg px-4 py-2 text-sm font-semibold">
            Valider la défausse
          </button>
        </div>
      )}

      {phase === "roundEnd" && roundResult && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2 text-center">
          <span style={fontBody} className="text-sm font-semibold">
            {SEAT_NAMES[roundResult.preneurSeat]} ({roundResult.preneurPts} pts, seuil {roundResult.target}) — {roundResult.chelem ? "Chelem ! (tous les plis) " : ""}{roundResult.success ? "Contrat réussi" : "Contrat chuté"}
          </span>
          <span style={fontMono} className="text-xs">
            {[0, 1, 2, 3].map((s) => `${SEAT_NAMES[s]}: ${roundResult.deltas[s] > 0 ? "+" : ""}${roundResult.deltas[s]}`).join(" · ")}
          </span>
          <button onClick={startNextRound} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-4 py-2 text-sm font-semibold">
            Donne suivante
          </button>
        </div>
      )}

      {phase === "playing" && (
        <>
          <div style={{ background: turnSeat === 0 ? GREEN_OK : PAPER_ALT, color: turnSeat === 0 ? PAPER : "#8d7a52" }} className="w-full rounded-lg py-1.5 text-center">
            <span style={fontBody} className="text-xs font-semibold">
              Preneur : {SEAT_NAMES[bestBid.seat]} ({CONTRACTS.find((c) => c.id === bestBid.contract).label}) · {thinking ? `${SEAT_NAMES[turnSeat]} joue…` : turnSeat === 0 ? "À toi de jouer" : ""}
            </span>
          </div>
          <div style={{ minHeight: 120, background: "radial-gradient(ellipse at 50% 30%, #2a6b52 0%, #1f4a3a 70%, #163528 100%)", border: "4px solid #6b5636", boxShadow: "inset 0 3px 12px rgba(0,0,0,.5)" }} className="flex items-center justify-center gap-2 rounded-2xl px-2 py-3">
            {trick.map((t, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <span style={{ ...fontBody, fontSize: 9, color: "rgba(250,245,230,0.8)" }}>{SEAT_NAMES[t.seat]}</span>
                <Card c={t.card} small disabled />
              </div>
            ))}
          </div>
          <div style={{ background: "linear-gradient(180deg,#9a7747,#6b4f2d)", border: "3px solid #3f2d17", borderRadius: 14, boxShadow: "inset 0 4px 8px rgba(0,0,0,.4)" }} className="flex flex-wrap gap-1.5 justify-center p-3 pt-4">
            {hands[0].map((c) => (
              <Card key={c.id} c={c} onClick={() => playCard(0, c)} disabled={turnSeat !== 0 || !legalForHuman.some((l) => l.id === c.id)} />
            ))}
          </div>
        </>
      )}

      <button onClick={restartGame} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="self-center text-xs flex items-center gap-1">
        <RefreshCw size={12} /> Recommencer la partie
      </button>
    </div>
  );
}

export default function Tarot4({ onBack }) {
  return (
    <GameScreen>
      <GameHeader accent={GAME_ACCENTS.tarot} rules={RULES.tarot} title="Tarot" icon={<Moon size={18} color={PAPER} />} onBack={onBack} showResetControls={false} />
      <Play />
      <p style={{ ...fontBody, color: "#f5efe0" }} className="text-xs text-center mt-3 opacity-70 max-w-sm">
        Version simplifiée : 4 joueurs, les 4 contrats (Petite, Garde, Garde sans, Garde contre le chien) et le chelem sont gérés.
      </p>
    </GameScreen>
  );
}
