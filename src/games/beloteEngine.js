const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["7", "8", "9", "10", "J", "Q", "K", "A"];
const NONTRUMP_ORDER = ["7", "8", "9", "J", "Q", "K", "10", "A"];
const TRUMP_ORDER = ["7", "8", "Q", "K", "10", "A", "9", "J"];
const NONTRUMP_VALUES = { 7: 0, 8: 0, 9: 0, J: 2, Q: 3, K: 4, 10: 10, A: 11 };
const TRUMP_VALUES = { 7: 0, 8: 0, Q: 3, K: 4, 10: 10, A: 11, 9: 14, J: 20 };

export function buildDeck() {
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
export function cardValue(card, trumpSuit) {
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
export function trickWinner(trick, trumpSuit) {
  const ledSuit = trick[0].card.suit;
  let best = trick[0];
  for (let i = 1; i < trick.length; i++) if (cardBeats(trick[i].card, best.card, ledSuit, trumpSuit)) best = trick[i];
  return best.seat;
}
export function legalCardsToPlay(hand, trick, trumpSuit, playerSeat) {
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
export function bestSuitFor(hand) {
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
export function aiChooseCard(hand, trick, trumpSuit, seat) {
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

function freshDeal() {
  const deck = buildDeck();
  return { 0: deck.splice(0, 8), 1: deck.splice(0, 8), 2: deck.splice(0, 8), 3: deck.splice(0, 8) };
}

export function initBeloteState(humanSeatCount = 4) {
  const dealer = 0;
  return {
    humanSeatCount,
    dealer,
    phase: "bidding",
    hands: freshDeal(),
    biddingSeat: (dealer + 1) % 4,
    passCount: 0,
    trumpSuit: null,
    preneur: null,
    trick: [],
    turnSeat: null,
    tricksWon: [],
    roundPlays: [],
    roundResult: null,
    teamScores: { A: 0, B: 0 },
  };
}

function finishRound(state, allTricks) {
  const teamOf = (seat) => (seat % 2 === 0 ? "A" : "B");
  let pointsA = 0,
    pointsB = 0;
  allTricks.forEach((t, i) => {
    const pts = t.cards.reduce((s, c) => s + cardValue(c, state.trumpSuit), 0) + (i === allTricks.length - 1 ? 10 : 0);
    if (teamOf(t.seat) === "A") pointsA += pts;
    else pointsB += pts;
  });
  const preneurTeam = teamOf(state.preneur);
  const preneurPts = preneurTeam === "A" ? pointsA : pointsB;
  const firstTeam = teamOf(allTricks[0].seat);
  const sweepTeam = allTricks.every((t) => teamOf(t.seat) === firstTeam) ? firstTeam : null;

  let beloteTeam = null;
  for (const seat of [0, 1, 2, 3]) {
    const playedByThisSeat = state.roundPlays.filter((p) => p.seat === seat).map((p) => p.card);
    const hasKing = playedByThisSeat.some((c) => c.suit === state.trumpSuit && c.rank === "K");
    const hasQueen = playedByThisSeat.some((c) => c.suit === state.trumpSuit && c.rank === "Q");
    if (hasKing && hasQueen) {
      beloteTeam = teamOf(seat);
      break;
    }
  }

  let finalA = pointsA,
    finalB = pointsB;
  let capot = false;
  if (sweepTeam) {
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

  const teamScores = { A: state.teamScores.A + finalA, B: state.teamScores.B + finalB };
  return {
    ...state,
    teamScores,
    roundResult: { pointsA: finalA, pointsB: finalB, preneurTeam, success: preneurPts >= 82, capot, sweepTeam, beloteTeam },
    phase: "roundEnd",
  };
}

/**
 * message shapes:
 * { type:'bid', seat, choice: '♠'|'♥'|'♦'|'♣'|'pass' }
 * { type:'play', seat, cardId }
 * { type:'nextRound' }
 */
export function beloteReducer(state, msg) {
  if (msg.type === "bid") {
    if (state.phase !== "bidding" || msg.seat !== state.biddingSeat) return state;
    const nextBids = state.passCount + 1;
    if (msg.choice === "pass") {
      if (nextBids >= 4) {
        const { suit: fallback } = bestSuitFor(state.hands[msg.seat]);
        return { ...state, trumpSuit: fallback, preneur: msg.seat, phase: "playing", turnSeat: (state.dealer + 1) % 4 };
      }
      return { ...state, passCount: nextBids, biddingSeat: (msg.seat + 1) % 4 };
    }
    return { ...state, trumpSuit: msg.choice, preneur: msg.seat, phase: "playing", turnSeat: (state.dealer + 1) % 4 };
  }

  if (msg.type === "play") {
    if (state.phase !== "playing" || msg.seat !== state.turnSeat || state.trick.length >= 4) return state;
    const hand = state.hands[msg.seat];
    const card = hand.find((c) => c.id === msg.cardId);
    if (!card) return state;
    const legal = legalCardsToPlay(hand, state.trick, state.trumpSuit, msg.seat);
    if (!legal.some((c) => c.id === card.id)) return state;

    const newHands = { ...state.hands, [msg.seat]: hand.filter((c) => c.id !== card.id) };
    const newTrick = [...state.trick, { seat: msg.seat, card }];
    const roundPlays = [...state.roundPlays, { seat: msg.seat, card }];
    let next = { ...state, hands: newHands, trick: newTrick, roundPlays };

    if (newTrick.length === 4) {
      const winner = trickWinner(newTrick, state.trumpSuit);
      const updatedTricks = [...state.tricksWon, { seat: winner, cards: newTrick.map((t) => t.card) }];
      next = { ...next, tricksWon: updatedTricks, trick: [] };
      if (Object.values(newHands).every((h) => h.length === 0)) {
        return finishRound(next, updatedTricks);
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
      hands: freshDeal(),
      biddingSeat: (newDealer + 1) % 4,
      passCount: 0,
      trumpSuit: null,
      preneur: null,
      trick: [],
      turnSeat: null,
      tricksWon: [],
      roundPlays: [],
      roundResult: null,
    };
  }

  return state;
}
