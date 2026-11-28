export const STOCK_SIZE_2P = 30;

/** `brutal`: only 8 Skip-Bo wilds instead of 18 (152 cards instead of 162). */
export function buildDeck(brutal = false) {
  const deck = [];
  let id = 0;
  for (let n = 1; n <= 12; n++) for (let i = 0; i < 12; i++) deck.push({ id: id++, kind: "number", value: n });
  for (let i = 0; i < (brutal ? 8 : 18); i++) deck.push({ id: id++, kind: "skipbo", value: null });
  return deck;
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Real Skip-Bo card colors: 1-4 blue, 5-8 green, 9-12 red. Purely cosmetic, matches the physical deck.
export function cardColor(card) {
  if (card.kind === "skipbo") return "skipbo";
  if (card.value <= 4) return "blue";
  if (card.value <= 8) return "green";
  return "red";
}

export const RAFALE_AT = 5; // cards played in a single turn that trigger a "rafale"

const cardRank = (c) => (c.kind === "skipbo" ? 12 : c.value);

/**
 * Brutal mode: the discard piles must stay in descending order — a card can only go on an
 * empty pile or on a card of equal or higher value (a Skip-Bo counts as 12). If NO pile
 * qualifies, any pile is allowed so you are never stuck. Outside brutal mode every pile is legal.
 */
export function legalDiscardPiles(state, seat, card) {
  const all = [0, 1, 2, 3];
  if (!state.rules?.brutal) return all;
  const ok = all.filter((i) => {
    const pile = state.discard[seat][i];
    return pile.length === 0 || cardRank(pile[pile.length - 1]) >= cardRank(card);
  });
  return ok.length > 0 ? ok : all;
}

/**
 * `rules.brutal` ("acharné"), no timer and nothing that touches another player's piles:
 *  - fewer wilds: 8 Skip-Bo cards instead of 18
 *  - descending discards (see legalDiscardPiles)
 *  - rafale: playing 5 cards in one turn makes every opponent start their next turn with one card fewer
 */
export function initGame(seats = ["A", "B"], stockSize = STOCK_SIZE_2P, rules = {}) {
  const deck = shuffle(buildDeck(!!rules.brutal));
  const stock = {};
  const hand = {};
  const discard = {};
  seats.forEach((s) => {
    stock[s] = deck.splice(0, stockSize);
    hand[s] = [];
    discard[s] = [[], [], [], []];
  });
  // Official first-turn rule: the starting player draws 5; others start empty and draw on their first turn.
  hand[seats[0]] = deck.splice(0, 5);
  return {
    seats,
    stock,
    hand,
    discard,
    building: [[], [], [], []],
    completedStash: [],
    drawPile: deck,
    turn: seats[0],
    turnNo: 1,
    turnPlays: 0,
    handPenalty: {},
    winner: null,
    rules: { brutal: !!rules.brutal, v: 3 },
    lastEvent: null, // { id, type: "complete" | "rafale", by, rafaleVictims }
  };
}

export function nextNeeded(pile) {
  return pile.length + 1;
}

export function canPlay(card, pile) {
  if (card.kind === "skipbo") return true;
  return card.value === nextNeeded(pile);
}

function refillHand(state, seat, target = 5) {
  const hand = [...state.hand[seat]];
  let drawPile = [...state.drawPile];
  let completedStash = [...state.completedStash];
  while (hand.length < target) {
    if (drawPile.length === 0) {
      if (completedStash.length === 0) break;
      drawPile = shuffle(completedStash);
      completedStash = [];
    }
    hand.push(drawPile.pop());
  }
  return { ...state, hand: { ...state.hand, [seat]: hand }, drawPile, completedStash };
}

function nextSeat(state, seat) {
  const i = state.seats.indexOf(seat);
  return state.seats[(i + 1) % state.seats.length];
}

function endTurn(state, seat) {
  const next = nextSeat(state, seat);
  const pen = (state.handPenalty || {})[next] || 0;
  const handPenalty = { ...(state.handPenalty || {}), [next]: 0 };
  return refillHand({ ...state, turn: next, turnNo: (state.turnNo || 0) + 1, turnPlays: 0, handPenalty }, next, Math.max(3, 5 - pen));
}

function discardAndPass(state, seat, card, pileIdx) {
  const newHand = state.hand[seat].filter((c) => c.id !== card.id);
  const newDiscard = state.discard[seat].map((p, i) => (i === pileIdx ? [...p, card] : p));
  return endTurn({ ...state, hand: { ...state.hand, [seat]: newHand }, discard: { ...state.discard, [seat]: newDiscard } }, seat);
}

/**
 * message shapes:
 * { type:'play', seat, source: 'stock'|{hand:cardId}|{discard:pileIdx}, buildingIdx }
 * { type:'discard', seat, cardId, pileIdx }
 */
export function reducer(state, msg) {
  if (state.winner) return state; // game over, ignore further actions

  if (msg.type === "play") {
    const { seat, source, buildingIdx } = msg;
    if (seat !== state.turn) return state;
    let card = null;
    let s = { ...state, stock: { ...state.stock }, hand: { ...state.hand }, discard: { ...state.discard } };

    if (source === "stock") {
      const pile = state.stock[seat];
      if (pile.length === 0) return state;
      card = pile[pile.length - 1];
      if (!canPlay(card, state.building[buildingIdx])) return state;
      s.stock[seat] = pile.slice(0, -1);
    } else if (source && typeof source === "object" && "hand" in source) {
      const idx = state.hand[seat].findIndex((c) => c.id === source.hand);
      if (idx === -1) return state;
      card = state.hand[seat][idx];
      if (!canPlay(card, state.building[buildingIdx])) return state;
      s.hand[seat] = state.hand[seat].filter((c) => c.id !== source.hand);
    } else if (source && typeof source === "object" && "discard" in source) {
      const pile = state.discard[seat][source.discard];
      if (!pile || pile.length === 0) return state;
      card = pile[pile.length - 1];
      if (!canPlay(card, state.building[buildingIdx])) return state;
      const newPiles = state.discard[seat].map((p, i) => (i === source.discard ? p.slice(0, -1) : p));
      s.discard[seat] = newPiles;
    } else {
      return state;
    }

    const newBuilding = state.building.map((p, i) => (i === buildingIdx ? [...p, card] : p));
    let completedStash = state.completedStash;
    let lastEvent = state.lastEvent;
    const evId = (state.lastEvent?.id ?? 0) + 1;
    const turnPlays = (state.turnPlays || 0) + 1;
    let handPenalty = state.handPenalty || {};
    if (newBuilding[buildingIdx].length === 12) {
      completedStash = [...completedStash, ...newBuilding[buildingIdx]];
      newBuilding[buildingIdx] = [];
      const id = evId;
      lastEvent = { id, type: "complete", by: seat, victims: [], rafaleVictims: [] };
    }
    if (state.rules?.brutal && turnPlays > 0 && turnPlays % RAFALE_AT === 0) {
      const rafaleVictims = state.seats.filter((o) => o !== seat);
      handPenalty = { ...handPenalty };
      rafaleVictims.forEach((o) => (handPenalty[o] = Math.min(2, (handPenalty[o] || 0) + 1)));
      lastEvent = lastEvent && lastEvent.id === evId ? { ...lastEvent, rafaleVictims, rafale: true } : { id: evId, type: "rafale", by: seat, victims: [], rafaleVictims, rafale: true };
    }
    s = { ...s, building: newBuilding, completedStash, lastEvent, turnPlays, handPenalty };

    if (source && typeof source === "object" && "hand" in source && s.hand[seat].length === 0) {
      s = refillHand(s, seat);
    }

    if (s.stock[seat].length === 0) {
      s = { ...s, winner: seat };
    }
    return s;
  }

  if (msg.type === "discard") {
    const { seat, cardId, pileIdx } = msg;
    if (seat !== state.turn) return state;
    const idx = state.hand[seat].findIndex((c) => c.id === cardId);
    if (idx === -1 || !(pileIdx >= 0 && pileIdx < 4)) return state;
    const card = state.hand[seat][idx];
    if (!legalDiscardPiles(state, seat, card).includes(pileIdx)) return state;
    return discardAndPass(state, seat, card, pileIdx);
  }

  return state;
}

export function totalCardsInPlay(state) {
  let n = state.drawPile.length + state.completedStash.length;
  state.seats.forEach((s) => {
    n += state.stock[s].length + state.hand[s].length;
    state.discard[s].forEach((p) => (n += p.length));
  });
  state.building.forEach((p) => (n += p.length));
  return n;
}

/**
 * Greedy AI heuristic — always tries to empty the stock pile first (that's the
 * win condition), then hand, then own discard tops; if nothing is playable it
 * discards to an empty pile of its own when one exists (keeps future options
 * open) or the first pile otherwise. Verified via full AI-vs-AI simulations for
 * 2 to 5 seats before wiring into the UI (no crashes, cards always conserved,
 * every simulated game reaches a winner).
 */
export function computeAiMove(state, seat) {
  const stock = state.stock[seat];
  if (stock.length > 0) {
    const card = stock[stock.length - 1];
    for (let b = 0; b < 4; b++) if (canPlay(card, state.building[b])) return { type: "play", seat, source: "stock", buildingIdx: b };
  }
  for (const c of state.hand[seat]) {
    for (let b = 0; b < 4; b++) if (canPlay(c, state.building[b])) return { type: "play", seat, source: { hand: c.id }, buildingIdx: b };
  }
  for (let di = 0; di < 4; di++) {
    const pile = state.discard[seat][di];
    if (pile.length === 0) continue;
    const c = pile[pile.length - 1];
    for (let b = 0; b < 4; b++) if (canPlay(c, state.building[b])) return { type: "play", seat, source: { discard: di }, buildingIdx: b };
  }
  if (state.hand[seat].length > 0) {
    // Discard the lowest-value card on the pile where it fits most snugly: an empty pile if there is one,
    // otherwise the pile whose top is closest above it (keeps descending order in brutal mode).
    const hand = state.hand[seat];
    const card = hand.reduce((best, c) => (cardRank(c) < cardRank(best) ? c : best), hand[0]);
    const legal = legalDiscardPiles(state, seat, card);
    let pileIdx = legal.find((i) => state.discard[seat][i].length === 0);
    if (pileIdx === undefined) {
      pileIdx = legal.reduce((best, i) => {
        const top = (p) => cardRank(state.discard[seat][p][state.discard[seat][p].length - 1]);
        return top(i) < top(best) ? i : best;
      }, legal[0]);
    }
    return { type: "discard", seat, cardId: card.id, pileIdx };
  }
  return null;
}
