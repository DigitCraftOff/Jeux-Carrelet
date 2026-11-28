const COLORS = ["red", "yellow", "green", "blue"];

export const DRAW_VALUES = { draw2: 2, draw5: 5, wild4: 4 };

/** `brutal` adds, per color, a "+5" and a "Passe-tous" (everyone else skips, you play again): 116 cards. */
export function buildDeck(brutal = false) {
  const deck = [];
  let uid = 0;
  COLORS.forEach((color) => {
    deck.push({ id: uid++, color, value: "0" });
    for (let n = 1; n <= 9; n++) {
      deck.push({ id: uid++, color, value: String(n) });
      deck.push({ id: uid++, color, value: String(n) });
    }
    ["skip", "reverse", "draw2"].forEach((v) => {
      deck.push({ id: uid++, color, value: v });
      deck.push({ id: uid++, color, value: v });
    });
  });
  if (brutal) {
    COLORS.forEach((color) => {
      deck.push({ id: uid++, color, value: "draw5" });
      deck.push({ id: uid++, color, value: "skipAll" });
    });
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ id: uid++, color: "wild", value: "wild" });
    deck.push({ id: uid++, color: "wild", value: "wild4" });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardPoints(c) {
  if (["skip", "reverse", "draw2"].includes(c.value)) return 20;
  if (["draw5", "skipAll"].includes(c.value)) return 30;
  if (["wild", "wild4"].includes(c.value)) return 50;
  return Number(c.value);
}

/**
 * `pendingStack`, if given, means a draw2/wild4 chain is active and the player
 * must either add to it with a matching card or draw the accumulated total —
 * nothing else is playable while a stack is pending. Only relevant when the
 * "empilement" house rule is on; normal calls omit it entirely.
 */
export function isPlayable(card, top, activeColor, pendingStack) {
  if (pendingStack) return pendingStack.any ? card.value in DRAW_VALUES : card.value === pendingStack.type;
  if (card.color === "wild") return true;
  return card.color === activeColor || card.value === top.value;
}

function modN(i, n) {
  return ((i % n) + n) % n;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Deals a fresh round. The first discarded card is never a wild; if it is an action card its effect applies to the first player, as in the official rules. */
function freshRound(seats, rules = {}, startIdx = 0) {
  const n = seats.length;
  const deck = buildDeck(!!rules.brutal);
  const hands = Object.fromEntries(seats.map((s) => [s, deck.splice(0, 7)]));
  let topIdx = deck.length - 1;
  while (["wild", "wild4"].includes(deck[topIdx].value)) topIdx--;
  const [first] = deck.splice(topIdx, 1);
  let round = {
    deck,
    discard: [first],
    hands,
    currentIdx: startIdx % n,
    direction: 1,
    activeColor: first.color,
    roundWinner: null,
    pendingStack: null,
    drawn: null,
    unoVulnerable: null,
  };
  if (first.value === "skip") {
    round.currentIdx = modN(round.currentIdx + 1, n);
  } else if (first.value === "reverse") {
    if (n === 2) round.currentIdx = modN(round.currentIdx + 1, n);
    else round.direction = -1;
  } else if (first.value === "skipAll") {
    round.currentIdx = modN(round.currentIdx + 1, n);
  } else if (first.value === "draw2" || first.value === "draw5") {
    const add = DRAW_VALUES[first.value];
    if (rules.stacking) {
      round.pendingStack = { type: first.value, count: add, any: !!rules.brutal };
    } else {
      const seat = seats[round.currentIdx];
      for (let i = 0; i < add; i++) round.hands[seat] = [...round.hands[seat], round.deck.pop()];
      round.currentIdx = modN(round.currentIdx + 1, n);
    }
  }
  return round;
}

export const MAX_NAME_LENGTH = 14;

function cleanName(raw) {
  return String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);
}

/**
 * `rules`: { stacking?, sevenZero?, unoCall? }
 *   stacking  — +2 on +2 (or +4 on +4) adds to the penalty and passes it on; whoever can't
 *               or won't add draws the whole pile.
 *   sevenZero — a 7 swaps your hand with an opponent's (automatic in a 2-player game);
 *               a 0 passes every hand one seat in the direction of play.
 *   unoCall   — you must say "UNO" when you go down to one card; if an opponent catches you
 *               before the next player moves, you draw 2.
 * `names`: optional map seat -> pseudo.
 */
export function initUnoState(seats, rules = {}, names = {}) {
  const brutal = !!rules.brutal;
  const r = { stacking: brutal || !!rules.stacking, sevenZero: !!rules.sevenZero, unoCall: !!rules.unoCall, brutal };
  const cleaned = {};
  seats.forEach((s) => {
    const nm = cleanName(names[s]);
    if (nm) cleaned[s] = nm;
  });
  return {
    seats,
    ...freshRound(seats, r, 0),
    totals: Object.fromEntries(seats.map((s) => [s, 0])),
    gameOver: false,
    rules: r,
    names: cleaned,
    roundNumber: 1,
  };
}

function refillDeckIfNeeded(deck, discard) {
  if (deck.length > 0) return { deck, discard };
  if (discard.length <= 1) return { deck, discard };
  const top = discard[discard.length - 1];
  return { deck: shuffle(discard.slice(0, -1)), discard: [top] };
}

function advance(state, steps) {
  return { ...state, currentIdx: modN(state.currentIdx + state.direction * steps, state.seats.length) };
}

function drawCards(state, seatIdx, count) {
  let { deck, discard } = state;
  const seat = state.seats[seatIdx];
  const newHand = [...state.hands[seat]];
  for (let i = 0; i < count; i++) {
    const r = refillDeckIfNeeded(deck, discard);
    deck = r.deck;
    discard = r.discard;
    if (deck.length === 0) break;
    newHand.push(deck.pop());
  }
  return { ...state, deck, discard, hands: { ...state.hands, [seat]: newHand } };
}

function rotateHands(state) {
  const n = state.seats.length;
  const hands = {};
  state.seats.forEach((seat, i) => {
    hands[seat] = state.hands[state.seats[modN(i - state.direction, n)]];
  });
  return { ...state, hands };
}

/**
 * message shapes:
 * { type:'play', seat, cardIndex, chosenColor?, swapWithSeat?, uno? }
 * { type:'draw', seat }        — draws one card (or takes a pending stack). If the drawn card is
 *                                 playable the player may play it or `pass`; otherwise the turn ends.
 * { type:'pass', seat }        — after drawing a playable card, keep it and end the turn
 * { type:'sayUno', seat }      — (unoCall rule) announce UNO
 * { type:'catchUno', seat }    — (unoCall rule) catch the vulnerable player; they draw 2
 * { type:'setName', seat, name }
 * { type:'nextRound' }
 * { type:'newGame' }
 */
export function unoReducer(state, msg) {
  const n = state.seats.length;
  const currentSeat = state.seats[state.currentIdx];
  const top = state.discard[state.discard.length - 1];
  const rules = state.rules || {};

  if (msg.type === "setName") {
    if (!state.seats.includes(msg.seat)) return state;
    let nm = cleanName(msg.name);
    if (!nm) return state;
    const taken = (x) => state.seats.some((s) => s !== msg.seat && (state.names?.[s] || "").toLowerCase() === x.toLowerCase());
    let candidate = nm;
    let k = 2;
    while (taken(candidate)) candidate = `${nm.slice(0, MAX_NAME_LENGTH - 2)} ${k++}`;
    return { ...state, names: { ...(state.names || {}), [msg.seat]: candidate } };
  }

  if (msg.type === "newGame") {
    if (!state.gameOver) return state;
    return {
      ...state,
      ...freshRound(state.seats, rules, 0),
      totals: Object.fromEntries(state.seats.map((s) => [s, 0])),
      gameOver: false,
      roundNumber: 1,
    };
  }

  if (msg.type === "nextRound") {
    if (!state.roundWinner || state.gameOver) return state;
    const roundNumber = (state.roundNumber || 1) + 1;
    return { ...state, ...freshRound(state.seats, rules, (roundNumber - 1) % n), roundNumber };
  }

  if (state.roundWinner || state.gameOver) return state;

  if (msg.type === "sayUno") {
    if (state.unoVulnerable && state.unoVulnerable === msg.seat) return { ...state, unoVulnerable: null };
    return state;
  }

  if (msg.type === "catchUno") {
    if (!state.unoVulnerable || msg.seat === state.unoVulnerable || !state.seats.includes(msg.seat)) return state;
    const idx = state.seats.indexOf(state.unoVulnerable);
    return { ...drawCards(state, idx, 2), unoVulnerable: null };
  }

  if (msg.seat !== currentSeat) return state;

  if (msg.type === "play") {
    const hand = state.hands[currentSeat];
    const card = hand[msg.cardIndex];
    if (!card || !isPlayable(card, top, state.activeColor, state.pendingStack)) return state;
    if (state.drawn != null && card.id !== state.drawn) return state; // after drawing, only the drawn card may be played
    if (card.color === "wild" && !COLORS.includes(msg.chosenColor)) return state;
    let swapSeat = null;
    if (rules.sevenZero && card.value === "7") {
      if (n === 2) swapSeat = state.seats.find((s) => s !== currentSeat);
      else {
        if (!msg.swapWithSeat || msg.swapWithSeat === currentSeat || !state.seats.includes(msg.swapWithSeat)) return state;
        swapSeat = msg.swapWithSeat;
      }
    }

    const newHand = hand.filter((_, i) => i !== msg.cardIndex);
    let next = {
      ...state,
      hands: { ...state.hands, [currentSeat]: newHand },
      discard: [...state.discard, card],
      activeColor: card.color === "wild" ? msg.chosenColor : card.color,
      drawn: null,
      unoVulnerable: null,
    };

    if (newHand.length === 0) {
      let bank = 0;
      state.seats.forEach((s) => {
        if (s !== currentSeat) bank += next.hands[s].reduce((sum, c) => sum + cardPoints(c), 0);
      });
      const totals = { ...state.totals, [currentSeat]: state.totals[currentSeat] + bank };
      const gameOver = totals[currentSeat] >= 500;
      return { ...next, totals, roundWinner: { seat: currentSeat, points: bank }, gameOver, pendingStack: null };
    }

    const victimIdx = () => modN(next.currentIdx + next.direction, n);
    if (card.value === "skip") {
      next = advance(next, 2);
    } else if (card.value === "reverse") {
      if (n === 2) next = advance(next, 2);
      else next = advance({ ...next, direction: next.direction * -1 }, 1);
    } else if (card.value === "skipAll") {
      next = advance(next, n); // everyone else is skipped: back to the same player
    } else if (card.value in DRAW_VALUES) {
      const add = DRAW_VALUES[card.value];
      if (rules.stacking) {
        const ps = state.pendingStack;
        const cur = ps && (ps.any || ps.type === card.value) ? ps.count : 0;
        next = advance({ ...next, pendingStack: { type: card.value, count: cur + add, any: !!rules.brutal } }, 1);
      } else {
        next = advance(drawCards(next, victimIdx(), add), 2);
      }
    } else if (swapSeat) {
      const mine = next.hands[currentSeat];
      next = { ...next, hands: { ...next.hands, [currentSeat]: next.hands[swapSeat], [swapSeat]: mine } };
      next = advance(next, 1);
    } else if (rules.sevenZero && card.value === "0") {
      next = advance(rotateHands(next), 1);
    } else {
      next = advance(next, 1);
    }

    // UNO call: whoever ends up with a single card must have said UNO (or be caught).
    if (rules.unoCall) {
      const lone = next.seats.filter((s) => next.hands[s].length === 1 && s === currentSeat);
      if (lone.length && !msg.uno) next = { ...next, unoVulnerable: currentSeat };
    }
    return next;
  }

  if (msg.type === "draw") {
    if (state.drawn != null) return state; // already drew this turn: play it or pass
    if (state.pendingStack) {
      let next = drawCards(state, state.currentIdx, state.pendingStack.count);
      return advance({ ...next, pendingStack: null, unoVulnerable: null }, 1);
    }
    const before = state.hands[currentSeat].length;
    let next = { ...state, unoVulnerable: null };
    // Normal rules: draw one card. Brutal mode: keep drawing until something is playable.
    for (let guard = 0; guard < 200; guard++) {
      const prev = next.hands[currentSeat].length;
      next = drawCards(next, next.currentIdx, 1);
      const hand = next.hands[currentSeat];
      if (hand.length === prev) break; // nothing left to draw
      const got = hand[hand.length - 1];
      const t = next.discard[next.discard.length - 1];
      if (isPlayable(got, t, next.activeColor, null)) return { ...next, drawn: got.id };
      if (!rules.brutal) break;
    }
    return advance(next, 1);
  }

  if (msg.type === "pass") {
    if (state.drawn == null) return state;
    return advance({ ...state, drawn: null, unoVulnerable: null }, 1);
  }

  return state;
}

/** Plays a bot's whole decision as a ready-to-dispatch message. `state` is the full game state. */
export function aiAct(state, seat) {
  const hand = state.hands[seat];
  const top = state.discard[state.discard.length - 1];

  // Maybe catch a human who forgot to say UNO.
  if (state.rules?.unoCall && state.unoVulnerable && state.unoVulnerable !== seat && Math.random() < 0.5) {
    return { type: "catchUno", seat };
  }
  if (state.seats[state.currentIdx] !== seat) return null;

  let candidates = hand;
  if (state.drawn != null) candidates = hand.filter((c) => c.id === state.drawn);
  const move = aiChooseMove(candidates, top, state.activeColor, state.pendingStack, hand);
  if (!move) return { type: state.drawn != null ? "pass" : "draw", seat };
  const card = candidates[move.cardIndex];
  const msg = { type: "play", seat, cardIndex: hand.indexOf(card) };
  if (move.chosenColor) msg.chosenColor = move.chosenColor;
  if (state.rules?.sevenZero && card.value === "7" && state.seats.length > 2) msg.swapWithSeat = aiPickSwapTarget(state.hands, seat, state.seats);
  if (hand.length === 2) msg.uno = true; // bots always remember
  return msg;
}

/** Simple AI: prefers non-wild cards, keeps wilds for when stuck, and names its most-held color for wilds. `fullHand` (optional) is used for color counting when `hand` is a filtered subset. */
export function aiChooseMove(hand, top, activeColor, pendingStack, fullHand) {
  const legal = hand.filter((c) => isPlayable(c, top, activeColor, pendingStack));
  if (legal.length === 0) return null;
  const nonWild = legal.filter((c) => c.color !== "wild");
  const card = (nonWild.length > 0 ? nonWild : legal)[0];
  const cardIndex = hand.indexOf(card);
  let chosenColor = null;
  if (card.color === "wild") {
    const remaining = (fullHand || hand).filter((c) => c.id !== card.id);
    const counts = { red: 0, yellow: 0, green: 0, blue: 0 };
    remaining.forEach((c) => {
      if (counts[c.color] !== undefined) counts[c.color]++;
    });
    chosenColor = Object.keys(counts).reduce((best, c) => (counts[c] > counts[best] ? c : best), "red");
  }
  return { cardIndex, chosenColor };
}

/** Swap target for the "7" rule: the opponent holding the fewest cards if we're holding many, otherwise the most. */
export function aiPickSwapTarget(hands, mySeat, seats) {
  const others = seats.filter((s) => s !== mySeat);
  const mine = hands[mySeat].length - 1;
  const pick = (cmp) => others.reduce((best, s) => (cmp(hands[s].length, hands[best].length) ? s : best), others[0]);
  return mine > 4 ? pick((a, b) => a < b) : pick((a, b) => a > b);
}
