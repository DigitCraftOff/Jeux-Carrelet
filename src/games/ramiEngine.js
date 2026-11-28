const SUITS = ["♠", "♥", "♦", "♣"];

export function buildDeck() {
  const deck = [];
  let id = 0;
  for (const suit of SUITS) for (let rank = 1; rank <= 13; rank++) deck.push({ id: id++, rank, suit });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardValue(rank) {
  return rank === 1 ? 1 : rank >= 11 ? 10 : rank;
}

export function isSet(cards) {
  if (cards.length < 3 || cards.length > 4) return false;
  const ranks = new Set(cards.map((c) => c.rank));
  const suits = new Set(cards.map((c) => c.suit));
  return ranks.size === 1 && suits.size === cards.length;
}

export function isRun(cards) {
  if (cards.length < 3) return false;
  const suits = new Set(cards.map((c) => c.suit));
  if (suits.size !== 1) return false;
  const ranks = [...cards.map((c) => c.rank)].sort((a, b) => a - b);
  for (let i = 1; i < ranks.length; i++) if (ranks[i] !== ranks[i - 1] + 1) return false;
  return true;
}

export function isValidMeld(cards) {
  return isSet(cards) || isRun(cards);
}

function reshuffleIfNeeded(deck, discard) {
  if (deck.length > 0) return { deck, discard };
  const top = discard[discard.length - 1];
  let rest = [...discard.slice(0, -1)];
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return { deck: rest, discard: [top] };
}

function freshGame(seats) {
  const deck = buildDeck();
  const hands = {};
  seats.forEach((s) => (hands[s] = deck.splice(0, 10)));
  const discard = [deck.pop()];
  const melds = Object.fromEntries(seats.map((s) => [s, []]));
  return { deck, discard, hands, melds, turn: seats[0], drawn: false, roundOver: null, noProgressStreak: 0 };
}

export function initRamiState(seats) {
  return { seats, ...freshGame(seats), totals: Object.fromEntries(seats.map((s) => [s, 0])) };
}

function nextSeat(seats, current) {
  const idx = seats.indexOf(current);
  return seats[(idx + 1) % seats.length];
}

function checkRoundEnd(state, seat) {
  if (state.hands[seat].length > 0) return state;
  const totals = { ...state.totals };
  let deadwood = 0;
  state.seats.forEach((s) => {
    if (s !== seat) {
      const dw = state.hands[s].reduce((sum, c) => sum + cardValue(c.rank), 0);
      totals[s] += dw;
      deadwood += dw;
    }
  });
  return { ...state, totals, roundOver: { winner: seat, deadwood } };
}

const STALEMATE_THRESHOLD_PER_SEAT = 40; // generous — real games rarely need anywhere near this many fruitless turns

function checkStalemate(state) {
  if (state.noProgressStreak < state.seats.length * STALEMATE_THRESHOLD_PER_SEAT) return state;
  const deadwoods = Object.fromEntries(state.seats.map((s) => [s, state.hands[s].reduce((sum, c) => sum + cardValue(c.rank), 0)]));
  const winner = state.seats.reduce((best, s) => (deadwoods[s] < deadwoods[best] ? s : best), state.seats[0]);
  const totals = { ...state.totals };
  state.seats.forEach((s) => {
    if (s !== winner) totals[s] += deadwoods[s];
  });
  return { ...state, totals, roundOver: { winner, deadwood: deadwoods[winner], stalemate: true } };
}

/**
 * message shapes:
 * { type:'draw', seat, source: 'stock'|'discard' }
 * { type:'meld', seat, cardIds: [...] }
 * { type:'discard', seat, cardId }
 * { type:'nextRound' }
 */
export function ramiReducer(state, msg) {
  if (msg.type === "draw") {
    if (state.roundOver || msg.seat !== state.turn || state.drawn) return state;
    if (msg.source === "stock") {
      const { deck, discard } = reshuffleIfNeeded(state.deck, state.discard);
      const newDeck = [...deck];
      const card = newDeck.pop();
      const hands = { ...state.hands, [msg.seat]: [...state.hands[msg.seat], card] };
      return { ...state, deck: newDeck, discard, hands, drawn: true };
    } else {
      if (state.discard.length === 0) return state;
      const discard = [...state.discard];
      const card = discard.pop();
      const hands = { ...state.hands, [msg.seat]: [...state.hands[msg.seat], card] };
      return { ...state, discard, hands, drawn: true };
    }
  }

  if (msg.type === "meld") {
    if (state.roundOver || msg.seat !== state.turn || !state.drawn) return state;
    const hand = state.hands[msg.seat];
    const cards = hand.filter((c) => msg.cardIds.includes(c.id));
    if (cards.length !== msg.cardIds.length || !isValidMeld(cards)) return state;
    const newHand = hand.filter((c) => !msg.cardIds.includes(c.id));
    const hands = { ...state.hands, [msg.seat]: newHand };
    const melds = { ...state.melds, [msg.seat]: [...state.melds[msg.seat], cards] };
    let next = { ...state, hands, melds, noProgressStreak: 0 };
    return checkRoundEnd(next, msg.seat);
  }

  if (msg.type === "discard") {
    if (state.roundOver || msg.seat !== state.turn || !state.drawn) return state;
    const hand = state.hands[msg.seat];
    const card = hand.find((c) => c.id === msg.cardId);
    if (!card) return state;
    const newHand = hand.filter((c) => c.id !== msg.cardId);
    const hands = { ...state.hands, [msg.seat]: newHand };
    const discard = [...state.discard, card];
    let next = { ...state, hands, discard, drawn: false, turn: nextSeat(state.seats, msg.seat), noProgressStreak: state.noProgressStreak + 1 };
    next = checkStalemate(next);
    if (next.roundOver) return next;
    return checkRoundEnd(next, msg.seat);
  }

  if (msg.type === "layoff") {
    if (state.roundOver || msg.seat !== state.turn || !state.drawn) return state;
    const hand = state.hands[msg.seat];
    const card = hand.find((c) => c.id === msg.cardId);
    const meldOwner = msg.meldOwnerSeat ?? msg.seat;
    const meld = state.melds[meldOwner]?.[msg.meldIndex];
    if (!card || !meld) return state;
    const validAsSet = isSet([...meld, card]);
    const validAsRun = isRun([...meld, card]);
    if (!validAsSet && !validAsRun) return state;
    const newMeldCards = validAsRun ? [...meld, card].sort((a, b) => a.rank - b.rank) : [...meld, card];
    const newHand = hand.filter((c) => c.id !== card.id);
    const melds = state.melds[meldOwner].map((m, i) => (i === msg.meldIndex ? newMeldCards : m));
    let next = { ...state, hands: { ...state.hands, [msg.seat]: newHand }, melds: { ...state.melds, [meldOwner]: melds }, noProgressStreak: 0 };
    return checkRoundEnd(next, msg.seat);
  }

  if (msg.type === "nextRound") {
    if (!state.roundOver) return state;
    return { ...state, ...freshGame(state.seats), totals: state.totals };
  }

  return state;
}

/** Finds every valid meld (3+ of a rank across suits, or 3+ consecutive same-suit run) among a hand. */
function findMelds(hand) {
  const melds = [];
  const byRank = {};
  hand.forEach((c) => (byRank[c.rank] ||= []).push(c));
  Object.values(byRank).forEach((group) => {
    if (group.length >= 3) melds.push(group.slice(0, 4));
  });
  const bySuit = {};
  hand.forEach((c) => (bySuit[c.suit] ||= []).push(c));
  Object.values(bySuit).forEach((group) => {
    const sorted = [...group].sort((a, b) => a.rank - b.rank);
    let run = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].rank === run[run.length - 1].rank + 1) {
        run.push(sorted[i]);
      } else {
        if (run.length >= 3) melds.push([...run]);
        run = [sorted[i]];
      }
    }
    if (run.length >= 3) melds.push(run);
  });
  return melds;
}

/**
 * Decides the AI's next move. `phase` is 'draw' or 'act' (whether this seat
 * still needs to draw, or has drawn and must meld/discard). Returns a message
 * ready to dispatch.
 */
export function aiRamiMove(state, seat) {
  const hand = state.hands[seat];
  if (!state.drawn) {
    const topDiscard = state.discard[state.discard.length - 1];
    if (topDiscard) {
      const withDiscard = [...hand, topDiscard];
      const melds = findMelds(withDiscard);
      if (melds.some((m) => m.some((c) => c.id === topDiscard.id))) {
        return { type: "draw", seat, source: "discard" };
      }
    }
    return { type: "draw", seat, source: "stock" };
  }
  const melds = findMelds(hand);
  if (melds.length > 0) {
    const best = melds.reduce((a, b) => (b.length > a.length ? b : a), melds[0]);
    return { type: "meld", seat, cardIds: best.map((c) => c.id) };
  }
  // No brand-new meld possible — try extending any exposed meld on the table before discarding.
  for (const ownerSeat of state.seats) {
    const ownerMelds = state.melds[ownerSeat] || [];
    for (let i = 0; i < ownerMelds.length; i++) {
      for (const card of hand) {
        const extended = [...ownerMelds[i], card];
        if (isSet(extended) || isRun(extended)) {
          return { type: "layoff", seat, cardId: card.id, meldIndex: i, meldOwnerSeat: ownerSeat };
        }
      }
    }
  }
  const meldedIds = new Set(melds.flat().map((c) => c.id));
  const candidates = hand.filter((c) => !meldedIds.has(c.id));
  const worst = (candidates.length > 0 ? candidates : hand).reduce((a, b) => (cardValue(b.rank) > cardValue(a.rank) ? b : a));
  return { type: "discard", seat, cardId: worst.id };
}
