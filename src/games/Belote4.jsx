import React, { useState, useMemo, useEffect } from "react";
import { Heart, Trophy, RefreshCw } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import Confetti from "../components/Confetti.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { RULES } from "../rulesContent.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontBody, fontMono, GAME_ACCENTS } from "../theme.js";

const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["7", "8", "9", "10", "J", "Q", "K", "A"];
const NONTRUMP_ORDER = ["7", "8", "9", "J", "Q", "K", "10", "A"];
const TRUMP_ORDER = ["7", "8", "Q", "K", "10", "A", "9", "J"];
const NONTRUMP_VALUES = { 7: 0, 8: 0, 9: 0, J: 2, Q: 3, K: 4, 10: 10, A: 11 };
const TRUMP_VALUES = { 7: 0, 8: 0, Q: 3, K: 4, 10: 10, A: 11, 9: 14, J: 20 };
const SEAT_NAMES = ["Toi", "IA (droite)", "Partenaire IA", "IA (gauche)"];

function buildDeck() {
  const deck = [];
  let id = 0;
  for (const suit of SUITS) for (const rank of RANKS) deck.push({ id: id++, suit, rank });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
function trumpRank(card) {
  return TRUMP_ORDER.indexOf(card.rank);
}
function nonTrumpRank(card) {
  return NONTRUMP_ORDER.indexOf(card.rank);
}
function cardValue(card, trumpSuit) {
  return card.suit === trumpSuit ? TRUMP_VALUES[card.rank] : NONTRUMP_VALUES[card.rank];
}
function cardBeats(a, b, ledSuit, trumpSuit) {
  const aTrump = a.suit === trumpSuit,
    bTrump = b.suit === trumpSuit;
  if (aTrump && !bTrump) return true;
  if (!aTrump && bTrump) return false;
  if (aTrump && bTrump) return trumpRank(a) > trumpRank(b);
  if (a.suit !== ledSuit) return false;
  if (b.suit !== ledSuit) return true;
  return nonTrumpRank(a) > nonTrumpRank(b);
}
function trickWinner(trick, trumpSuit) {
  const ledSuit = trick[0].card.suit;
  let best = trick[0];
  for (let i = 1; i < trick.length; i++) if (cardBeats(trick[i].card, best.card, ledSuit, trumpSuit)) best = trick[i];
  return best.seat;
}
function legalCardsToPlay(hand, trick, trumpSuit, playerSeat) {
  if (trick.length === 0) return hand.slice();
  const ledSuit = trick[0].card.suit;
  const winnerSeat = trickWinner(trick, trumpSuit);
  const partnerSeat = (playerSeat + 2) % 4;
  const partnerIsWinning = winnerSeat === partnerSeat;
  const ownLed = hand.filter((c) => c.suit === ledSuit);
  if (ownLed.length > 0) {
    if (ledSuit === trumpSuit) {
      const trumpsInTrick = trick.filter((t) => t.card.suit === trumpSuit);
      const bestTrumpSoFar = trumpsInTrick.reduce((best, t) => (!best || trumpRank(t.card) > trumpRank(best.card) ? t : best), null);
      const higher = ownLed.filter((c) => trumpRank(c) > trumpRank(bestTrumpSoFar.card));
      return higher.length > 0 ? higher : ownLed;
    }
    return ownLed;
  }
  const ownTrump = hand.filter((c) => c.suit === trumpSuit);
  if (ownTrump.length === 0) return hand.slice();
  if (partnerIsWinning) return hand.slice();
  const trumpsInTrick = trick.filter((t) => t.card.suit === trumpSuit);
  if (trumpsInTrick.length > 0) {
    const bestTrumpSoFar = trumpsInTrick.reduce((best, t) => (!best || trumpRank(t.card) > trumpRank(best.card) ? t : best), null);
    const higher = ownTrump.filter((c) => trumpRank(c) > trumpRank(bestTrumpSoFar.card));
    return higher.length > 0 ? higher : ownTrump;
  }
  return ownTrump;
}
function suitStrength(hand, suit) {
  return hand.filter((c) => c.suit === suit).reduce((s, c) => s + TRUMP_VALUES[c.rank], 0) + hand.filter((c) => c.suit !== suit && c.rank === "A").length * 6;
}
function bestSuitFor(hand) {
  let best = SUITS[0],
    bestScore = -1;
  for (const s of SUITS) {
    const score = suitStrength(hand, s);
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return { suit: best, score: bestScore };
}
function aiChooseCard(hand, trick, trumpSuit, seat) {
  const legal = legalCardsToPlay(hand, trick, trumpSuit, seat);
  if (trick.length === 0) {
    const nonTrumpAces = legal.filter((c) => c.rank === "A" && c.suit !== trumpSuit);
    if (nonTrumpAces.length > 0) return nonTrumpAces[0];
    return legal.reduce((min, c) => (cardValue(c, trumpSuit) < cardValue(min, trumpSuit) ? c : min), legal[0]);
  }
  const ledSuit = trick[0].card.suit;
  const currentBestCard = trick.reduce((b, t) => (cardBeats(t.card, b, ledSuit, trumpSuit) ? t.card : b), trick[0].card);
  const winning = legal.filter((c) => cardBeats(c, currentBestCard, ledSuit, trumpSuit));
  if (winning.length > 0) return winning.reduce((min, c) => (cardValue(c, trumpSuit) < cardValue(min, trumpSuit) ? c : min), winning[0]);
  return legal.reduce((min, c) => (cardValue(c, trumpSuit) < cardValue(min, trumpSuit) ? c : min), legal[0]);
}

function Card({ c, onClick, disabled, small }) {
  const isRed = c.suit === "♥" || c.suit === "♦";
  const w = small ? 34 : 46;
  const h = w * 1.4;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        width: w,
        height: h,
        background: "linear-gradient(160deg, #faf5ea 0%, #f0e9d8 100%)",
        border: "2px solid #e4dcc4",
        borderRadius: 6,
        boxShadow: "0 1px 0 rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.15)",
        color: isRed ? RED : INK,
        ...fontMono,
        fontWeight: 700,
        fontSize: small ? 12 : 14,
        opacity: disabled ? 0.35 : 1,
      }}
      className="shrink-0 flex flex-col items-center justify-center active:scale-95 transition"
    >
      <span>{c.rank}</span>
      <span>{c.suit}</span>
    </button>
  );
}

function freshDeal() {
  const deck = buildDeck();
  return { 0: deck.splice(0, 8), 1: deck.splice(0, 8), 2: deck.splice(0, 8), 3: deck.splice(0, 8) };
}

function Play() {
  const [dealer, setDealer] = usePersistentState("belote4:dealer", 0);
  const [phase, setPhase] = useState("bidding");
  const [hands, setHands] = useState(freshDeal);
  const [biddingSeat, setBiddingSeat] = useState((dealer + 1) % 4);
  const [passCount, setPassCount] = useState(0);
  const [trumpSuit, setTrumpSuit] = useState(null);
  const [preneur, setPreneur] = useState(null);
  const [trick, setTrick] = useState([]);
  const [turnSeat, setTurnSeat] = useState(null);
  const [tricksWon, setTricksWon] = useState([]);
  const roundPlaysRef = React.useRef([]);
  const [roundResult, setRoundResult] = useState(null);
  const [teamScores, setTeamScores] = usePersistentState("belote4:scores", { A: 0, B: 0 });
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    if (phase !== "bidding" || biddingSeat === 0) return;
    setThinking(true);
    const t = setTimeout(() => {
      const { suit, score } = bestSuitFor(hands[biddingSeat]);
      if (score >= 18 || passCount + 1 >= 4) {
        setTrumpSuit(suit);
        setPreneur(biddingSeat);
        setPhase("playing");
        setTurnSeat((dealer + 1) % 4);
      } else {
        setPassCount((p) => p + 1);
        setBiddingSeat((s) => (s + 1) % 4);
      }
      setThinking(false);
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, biddingSeat]);

  function humanBid(suit) {
    if (suit === "pass") {
      if (passCount + 1 >= 4) {
        const { suit: fallback } = bestSuitFor(hands[0]);
        setTrumpSuit(fallback);
        setPreneur(0);
        setPhase("playing");
        setTurnSeat((dealer + 1) % 4);
      } else {
        setPassCount((p) => p + 1);
        setBiddingSeat((s) => (s + 1) % 4);
      }
      return;
    }
    setTrumpSuit(suit);
    setPreneur(0);
    setPhase("playing");
    setTurnSeat((dealer + 1) % 4);
  }

  const legalForHuman = useMemo(() => {
    if (phase !== "playing" || turnSeat !== 0) return [];
    return legalCardsToPlay(hands[0], trick, trumpSuit, 0);
  }, [phase, turnSeat, hands, trick, trumpSuit]);

  function playCard(seat, card) {
    const newHands = { ...hands, [seat]: hands[seat].filter((c) => c.id !== card.id) };
    const newTrick = [...trick, { seat, card }];
    setHands(newHands);
    setTrick(newTrick);
    roundPlaysRef.current.push({ seat, card });
    if (newTrick.length === 4) {
      const winner = trickWinner(newTrick, trumpSuit);
      setTimeout(() => {
        const updatedTricks = [...tricksWon, { seat: winner, cards: newTrick.map((t) => t.card) }];
        setTricksWon(updatedTricks);
        setTrick([]);
        if (Object.values(newHands).every((h) => h.length === 0)) {
          finishRound(updatedTricks);
        } else {
          setTurnSeat(winner);
        }
      }, 900);
    } else {
      setTurnSeat((seat + 1) % 4);
    }
  }

  useEffect(() => {
    if (phase !== "playing" || turnSeat === 0 || turnSeat === null || trick.length === 4) return;
    setThinking(true);
    const t = setTimeout(() => {
      const card = aiChooseCard(hands[turnSeat], trick, trumpSuit, turnSeat);
      playCard(turnSeat, card);
      setThinking(false);
    }, 550);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, turnSeat, trick.length]);

  function finishRound(allTricks) {
    const teamOf = (seat) => (seat % 2 === 0 ? "A" : "B");
    let pointsA = 0,
      pointsB = 0;
    allTricks.forEach((t, i) => {
      const pts = t.cards.reduce((s, c) => s + cardValue(c, trumpSuit), 0) + (i === allTricks.length - 1 ? 10 : 0);
      if (teamOf(t.seat) === "A") pointsA += pts;
      else pointsB += pts;
    });
    const preneurTeam = teamOf(preneur);
    const preneurPts = preneurTeam === "A" ? pointsA : pointsB;
    const firstTeam = teamOf(allTricks[0].seat);
    const sweepTeam = allTricks.every((t) => teamOf(t.seat) === firstTeam) ? firstTeam : null;

    // Belote-Rebelote: whichever seat played BOTH the King and Queen of trump this round earns their team +20.
    let beloteTeam = null;
    for (const seat of [0, 1, 2, 3]) {
      const playedByThisSeat = roundPlaysRef.current.filter((p) => p.seat === seat).map((p) => p.card);
      const hasKing = playedByThisSeat.some((c) => c.suit === trumpSuit && c.rank === 14);
      const hasQueen = playedByThisSeat.some((c) => c.suit === trumpSuit && c.rank === 13);
      if (hasKing && hasQueen) {
        beloteTeam = teamOf(seat);
        break;
      }
    }

    let finalA = pointsA,
      finalB = pointsB;
    let capot = false;
    if (sweepTeam) {
      // Whoever wins every trick scores 252, regardless of whether it's the attacking or defending side.
      capot = true;
      finalA = sweepTeam === "A" ? 252 : 0;
      finalB = sweepTeam === "B" ? 252 : 0;
    } else if (preneurPts < 82) {
      if (preneurTeam === "A") {
        finalA = 0;
        finalB = 162;
      } else {
        finalB = 0;
        finalA = 162;
      }
    }
    if (beloteTeam === "A") finalA += 20;
    if (beloteTeam === "B") finalB += 20;
    setTeamScores((s) => ({ A: s.A + finalA, B: s.B + finalB }));
    setRoundResult({ pointsA: finalA, pointsB: finalB, preneurTeam, success: preneurPts >= 82, capot, sweepTeam, beloteTeam });
    setPhase("roundEnd");
  }

  function startNextRound() {
    const newDealer = (dealer + 1) % 4;
    setDealer(newDealer);
    setHands(freshDeal());
    setPhase("bidding");
    setBiddingSeat((newDealer + 1) % 4);
    setPassCount(0);
    setTrumpSuit(null);
    setPreneur(null);
    setTrick([]);
    setTurnSeat(null);
    setTricksWon([]);
    setRoundResult(null);
    roundPlaysRef.current = [];
  }
  function restartGame() {
    setTeamScores({ A: 0, B: 0 });
    startNextRound();
  }

  const gameOver = teamScores.A >= 501 || teamScores.B >= 501;
  const humanWon = gameOver && teamScores.A > teamScores.B;

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-2xl rounded-2xl card-shadow p-4 flex flex-col gap-3">
      <div className="flex items-center justify-center gap-4">
        <span style={fontMono} className="text-xs">Toi+Partenaire: {teamScores.A}</span>
        <span style={fontMono} className="text-xs">Adversaires: {teamScores.B}</span>
      </div>

      {gameOver && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="rounded-xl p-3 flex items-center gap-2 justify-center">
          {humanWon && <Confetti count={24} />}
          <Trophy size={16} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">{humanWon ? "Votre équipe gagne !" : "L'équipe adverse gagne"}</span>
        </div>
      )}

      {!gameOver && phase === "bidding" && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2">
          <span style={fontBody} className="text-sm text-center">{thinking ? `${SEAT_NAMES[biddingSeat]} réfléchit…` : biddingSeat === 0 ? "À toi : choisis l'atout ou passe" : ""}</span>
          {biddingSeat === 0 && !thinking && (
            <div className="flex flex-wrap gap-2 justify-center">
              {SUITS.map((s) => (
                <button key={s} onClick={() => humanBid(s)} style={{ background: FELT, color: PAPER, ...fontMono }} className="rounded-lg w-12 h-12 text-xl font-bold">
                  {s}
                </button>
              ))}
              <button onClick={() => humanBid("pass")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="rounded-lg px-4 py-2 text-sm font-semibold">
                Passer
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5 justify-center">
            {hands[0].map((c) => (
              <Card key={c.id} c={c} small disabled />
            ))}
          </div>
        </div>
      )}

      {!gameOver && phase === "roundEnd" && roundResult && (
        <div style={{ background: PAPER_ALT }} className="rounded-xl p-3 flex flex-col items-center gap-2 text-center">
          <span style={fontBody} className="text-sm font-semibold">
            Atout {trumpSuit} — {roundResult.capot ? `Capot pour ${roundResult.sweepTeam === "A" ? "votre équipe" : "l'adversaire"} !` : roundResult.success ? "Contrat réussi" : "Contrat chuté"} : {roundResult.pointsA} - {roundResult.pointsB}
            {roundResult.beloteTeam && ` (+20 Belote-Rebelote pour ${roundResult.beloteTeam === "A" ? "votre équipe" : "l'adversaire"})`}
          </span>
          <button onClick={startNextRound} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-4 py-2 text-sm font-semibold">
            Donne suivante
          </button>
        </div>
      )}

      {!gameOver && phase === "playing" && (
        <>
          <div style={{ background: turnSeat === 0 ? GREEN_OK : PAPER_ALT, color: turnSeat === 0 ? PAPER : "#8d7a52" }} className="w-full rounded-lg py-1.5 text-center">
            <span style={fontBody} className="text-xs font-semibold">
              Atout : <strong style={fontMono}>{trumpSuit}</strong> ({SEAT_NAMES[preneur]}) · {thinking ? `${SEAT_NAMES[turnSeat]} joue…` : turnSeat === 0 ? "À toi de jouer" : ""}
            </span>
          </div>

          <div style={{ minHeight: 80 }} className="flex items-center justify-center gap-2">
            {trick.map((t, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <span style={{ ...fontBody, fontSize: 9, color: "#8d7a52" }}>{SEAT_NAMES[t.seat]}</span>
                <Card c={t.card} small disabled />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 justify-center">
            {hands[0].map((c) => (
              <Card key={c.id} c={c} onClick={() => playCard(0, c)} disabled={turnSeat !== 0 || !legalForHuman.some((l) => l.id === c.id)} />
            ))}
          </div>

          <div className="flex justify-center gap-4" style={fontMono}>
            {[1, 2, 3].map((s) => (
              <span key={s} style={{ fontSize: 10, color: "#8d7a52" }}>
                {SEAT_NAMES[s]}: {hands[s].length}
              </span>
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

export default function Belote4({ onBack }) {
  return (
    <GameScreen>
      <GameHeader accent={GAME_ACCENTS.belote} rules={RULES.belote} title="Belote" icon={<Heart size={18} color={PAPER} />} onBack={onBack} showResetControls={false} />
      <Play />
      <p style={{ ...fontBody, color: PAPER_LINE }} className="text-xs text-center mt-3 opacity-70 max-w-sm">
        Version simplifiée : pas de carte retournée pour l'enchère (chacun annonce directement une couleur ou passe), pas de belote-rebelote automatique.
      </p>
    </GameScreen>
  );
}
