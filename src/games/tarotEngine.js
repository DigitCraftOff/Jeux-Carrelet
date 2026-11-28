const SUITS = ["♠", "♥", "♦", "♣"];
const TARGET_BY_OUDLERS = { 0: 56, 1: 51, 2: 41, 3: 36 };
export const CONTRACTS = [
  { id: "petite", label: "Petite", mult: 1 },
  { id: "garde", label: "Garde", mult: 2 },
  { id: "gardeSans", label: "Garde sans", mult: 4 },
  { id: "gardeContre", label: "Garde contre", mult: 6 },
];

export function buildDeck() {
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
export function pointValue(card) {
  if (card.suit === "excuse") return 4.5;
  if (card.suit === "atout") return card.rank === 1 || card.rank === 21 ? 4.5 : 0.5;
  if (card.rank >= 11) return { 11: 1.5, 12: 2.5, 13: 3.5, 14: 4.5 }[card.rank];
  return 0.5;
}
export function isBout(card) {
  return card.suit === "excuse" || (card.suit === "atout" && (card.rank === 1 || card.rank === 21));
}
function isRoyal(card) {
  return card.rank === 14 && card.suit !== "atout" && card.suit !== "excuse";
}
export function trickWinner(trick) {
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
export function legalCardsToPlay(hand, trick) {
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
export function aiChooseCard(hand, trick) {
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
export function bidStrength(hand) {
  const oudlers = hand.filter(isBout).length;
  const trumps = hand.filter((c) => c.suit === "atout").length;
  const kings = hand.filter((c) => c.rank === 14).length;
  return oudlers * 12 + trumps * 3 + kings * 6;
}
export function aiChooseBid(hand) {
  const strength = bidStrength(hand);
  if (strength >= 75) return "gardeContre";
  if (strength >= 60) return "gardeSans";
  if (strength >= 45) return "garde";
  if (strength >= 25) return "petite";
  return null;
}
export function aiChooseDiscard(combined) {
  const nonBouts = combined.filter((c) => !isBout(c));
  const sorted = [...nonBouts].sort((a, b) => pointValue(a) - pointValue(b));
  return sorted.slice(0, 6).map((c) => c.id);
}

function freshDeal() {
  const deck = buildDeck();
  const chien = deck.splice(0, 6);
  const hands = { 0: deck.splice(0, 18), 1: deck.splice(0, 18), 2: deck.splice(0, 18), 3: deck.splice(0, 18) };
  return { hands, chien };
}

export function initTarotState(humanSeatCount = 4) {
  const dealer = 0;
  return {
    humanSeatCount,
    dealer,
    phase: "bidding",
    ...freshDeal(),
    biddingSeat: (dealer + 1) % 4,
    bestBid: null,
    bidsGiven: 0,
    chienDiscard: [],
    trick: [],
    turnSeat: null,
    captured: { 0: [], 1: [], 2: [], 3: [] },
    roundResult: null,
    totals: { 0: 0, 1: 0, 2: 0, 3: 0 },
  };
}

function finalizeBidding(state, winning) {
  const final = winning || { seat: state.dealer, contract: "petite" };
  if (final.contract === "gardeSans" || final.contract === "gardeContre") {
    return { ...state, bestBid: final, phase: "playing", turnSeat: (state.dealer + 1) % 4 };
  }
  return { ...state, bestBid: final, phase: "discard" };
}

function finishRound(state, finalCaptured) {
  const preneurSeat = state.bestBid.seat;
  const chienCountsForPreneur = state.bestBid.contract === "gardeSans";
  const chienPts = chienCountsForPreneur ? state.chien.reduce((s, c) => s + pointValue(c), 0) : 0;
  const chienOudlers = chienCountsForPreneur ? state.chien.filter(isBout).length : 0;
  const preneurPts = finalCaptured[preneurSeat].reduce((s, c) => s + pointValue(c), 0) + chienPts;
  const oudlersCount = finalCaptured[preneurSeat].filter(isBout).length + chienOudlers;
  const target = TARGET_BY_OUDLERS[oudlersCount];
  const diff = preneurPts - target;
  const success = diff >= 0;
  const base = Math.abs(diff) + 25;
  const mult = CONTRACTS.find((c) => c.id === state.bestBid.contract).mult;
  const defenders = [0, 1, 2, 3].filter((s) => s !== preneurSeat);
  const chelem = defenders.every((d) => finalCaptured[d].length === 0);
  let signed = (success ? 1 : -1) * base * mult;
  if (chelem) signed += 200;
  const deltas = { [preneurSeat]: Math.round(signed) };
  defenders.forEach((d) => (deltas[d] = Math.round(-signed / 3)));
  const totals = { ...state.totals };
  [0, 1, 2, 3].forEach((s) => (totals[s] += deltas[s]));
  return { ...state, totals, roundResult: { preneurSeat, preneurPts, target, success, deltas, chelem }, phase: "roundEnd" };
}

/**
 * message shapes:
 * { type:'bid', seat, contract: 'petite'|'garde'|'gardeSans'|'gardeContre'|null }
 * { type:'discard', seat, cardIds: [...6] }
 * { type:'play', seat, cardId }
 * { type:'nextRound' }
 */
export function tarotReducer(state, msg) {
  if (msg.type === "bid") {
    if (state.phase !== "bidding" || msg.seat !== state.biddingSeat) return state;
    const currentMult = state.bestBid ? CONTRACTS.find((c) => c.id === state.bestBid.contract).mult : 0;
    const choiceMult = msg.contract ? CONTRACTS.find((c) => c.id === msg.contract).mult : 0;
    const newBest = msg.contract && choiceMult > currentMult ? { seat: msg.seat, contract: msg.contract } : state.bestBid;
    const nextBids = state.bidsGiven + 1;
    if (nextBids >= 4) return finalizeBidding({ ...state, bestBid: newBest }, newBest);
    return { ...state, bestBid: newBest, bidsGiven: nextBids, biddingSeat: (msg.seat + 1) % 4 };
  }

  if (msg.type === "discard") {
    if (state.phase !== "discard" || msg.seat !== state.bestBid.seat) return state;
    const combined = [...state.hands[msg.seat], ...state.chien];
    const cards = combined.filter((c) => msg.cardIds.includes(c.id));
    if (cards.length !== 6 || cards.some(isBout)) return state;
    const newHand = combined.filter((c) => !msg.cardIds.includes(c.id));
    const captured = { ...state.captured, [msg.seat]: [...state.captured[msg.seat], ...cards] };
    return { ...state, hands: { ...state.hands, [msg.seat]: newHand }, captured, chienDiscard: cards, phase: "playing", turnSeat: (state.dealer + 1) % 4 };
  }

  if (msg.type === "play") {
    if (state.phase !== "playing" || msg.seat !== state.turnSeat || state.trick.length >= 4) return state;
    const hand = state.hands[msg.seat];
    const card = hand.find((c) => c.id === msg.cardId);
    if (!card) return state;
    const legal = legalCardsToPlay(hand, state.trick);
    if (!legal.some((c) => c.id === card.id)) return state;

    const newHands = { ...state.hands, [msg.seat]: hand.filter((c) => c.id !== card.id) };
    const newTrick = [...state.trick, { seat: msg.seat, card }];
    let next = { ...state, hands: newHands, trick: newTrick };

    if (newTrick.length === 4) {
      const winner = trickWinner(newTrick);
      const captured = { ...state.captured, [winner]: [...state.captured[winner], ...newTrick.map((t) => t.card)] };
      next = { ...next, captured, trick: [] };
      if (Object.values(newHands).every((h) => h.length === 0)) {
        return finishRound(next, captured);
      }
      return { ...next, turnSeat: winner };
    }
    return { ...next, turnSeat: (msg.seat + 1) % 4 };
  }

  if (msg.type === "nextRound") {
    if (state.phase !== "roundEnd") return state;
    const newDealer = (state.dealer + 1) % 4;
    return {
      ...state,
      dealer: newDealer,
      phase: "bidding",
      ...freshDeal(),
      biddingSeat: (newDealer + 1) % 4,
      bestBid: null,
      bidsGiven: 0,
      chienDiscard: [],
      trick: [],
      turnSeat: null,
      captured: { 0: [], 1: [], 2: [], 3: [] },
      roundResult: null,
    };
  }

  return state;
}
