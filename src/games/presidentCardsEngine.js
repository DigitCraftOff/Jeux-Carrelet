// Président (Trou du Cul) — the actual card game, 3 to 6 players, 52 cards.
// Power order: 3 < 4 < … < 10 < V < D < R < A < 2. A 2 clears the table.
import { titleFor, TITLE_POINTS } from "./presidentEngine.js";

export const RANKS = ["3", "4", "5", "6", "7", "8", "9", "10", "V", "D", "R", "A", "2"];
export const SUITS = ["♣", "♦", "♥", "♠"];
export const TWO = 12;

export function buildDeck() {
  const cards = [];
  for (let p = 0; p < 13; p++) for (let s = 0; s < 4; s++) cards.push({ id: p * 4 + s, p, s });
  return cards;
}
export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const byPower = (a, b) => a.p - b.p || a.s - b.s;

function dealRound(seats, rnd) {
  const deck = shuffle(buildDeck(), rnd);
  const hands = Object.fromEntries(seats.map((s) => [s, []]));
  deck.forEach((c, i) => hands[seats[i % seats.length]].push(c));
  seats.forEach((s) => hands[s].sort(byPower));
  return hands;
}

function nextActive(state, from, skipPassed = false) {
  const n = state.seats.length;
  let i = state.seats.indexOf(from);
  for (let k = 1; k <= n; k++) {
    const s = state.seats[(i + k) % n];
    if (state.hands[s].length > 0 && !(skipPassed && state.passed.includes(s))) return s;
  }
  return null;
}

export function initPresidentCards(seats, names = {}, rnd = Math.random) {
  const hands = dealRound(seats, rnd);
  const first = seats.find((s) => hands[s].some((c) => c.id === 0)) || seats[0]; // holder of the 3♣
  return {
    seats,
    names: { ...names },
    hands,
    pile: null, // { cards, p, n, by }
    turn: first,
    passed: [],
    finished: [],
    phase: "play", // play | exchange | roundEnd
    exchange: [], // [{ seat, to, n, got: [cards] }] still to give
    roundNo: 1,
    scores: Object.fromEntries(seats.map((s) => [s, 0])),
    lastTitles: null,
    lastRoundDelta: null,
    lastAction: null,
    actionId: 0,
  };
}

export function checkPlay(state, seat, ids) {
  if (state.phase !== "play") return { ok: false, reason: "Pas le moment de jouer." };
  if (state.turn !== seat) return { ok: false, reason: "Ce n'est pas ton tour." };
  const cards = ids.map((id) => state.hands[seat].find((c) => c.id === id));
  if (cards.length === 0 || cards.some((c) => !c)) return { ok: false, reason: "Choisis au moins une carte." };
  if (new Set(ids).size !== ids.length) return { ok: false, reason: "Cartes en double." };
  if (cards.some((c) => c.p !== cards[0].p)) return { ok: false, reason: "Il faut jouer des cartes de même valeur." };
  if (state.pile) {
    if (cards.length !== state.pile.n) return { ok: false, reason: `Il faut jouer exactement ${state.pile.n} carte${state.pile.n > 1 ? "s" : ""}.` };
    if (cards[0].p <= state.pile.p) return { ok: false, reason: "Il faut jouer plus fort que la table." };
  }
  return { ok: true, cards };
}

/** Every legal play for `seat` right now, as arrays of card ids. */
export function legalPlays(state, seat) {
  if (state.phase !== "play" || state.turn !== seat) return [];
  const groups = {};
  state.hands[seat].forEach((c) => (groups[c.p] ||= []).push(c));
  const out = [];
  Object.values(groups).forEach((g) => {
    if (state.pile) {
      if (g[0].p > state.pile.p && g.length >= state.pile.n) out.push(g.slice(0, state.pile.n).map((c) => c.id));
    } else {
      for (let n = 1; n <= g.length; n++) out.push(g.slice(0, n).map((c) => c.id));
    }
  });
  return out;
}

function endTrick(state, leader) {
  state.pile = null;
  state.passed = [];
  state.turn = leader;
}

function finishPlayer(state, seat) {
  state.finished.push(seat);
  const remaining = state.seats.filter((s) => state.hands[s].length > 0);
  if (remaining.length <= 1) {
    if (remaining.length === 1) state.finished.push(remaining[0]);
    // Round over: assign titles & points.
    const total = state.seats.length;
    const titles = {};
    const delta = {};
    state.finished.forEach((s, rank) => {
      titles[s] = titleFor(rank, total);
      delta[s] = TITLE_POINTS[titles[s]];
      state.scores[s] += delta[s];
    });
    state.lastTitles = titles;
    state.lastRoundDelta = delta;
    state.phase = "roundEnd";
    state.pile = null;
    state.passed = [];
    return true;
  }
  return false;
}

export function presidentCardsReducer(state, msg) {
  if (!state) return state;
  const s = { ...state, hands: { ...state.hands }, passed: [...state.passed], finished: [...state.finished], scores: { ...state.scores }, names: { ...state.names } };

  if (msg.type === "setName") {
    if (!s.seats.includes(msg.seat) || s.names[msg.seat] !== undefined) return state;
    let name = String(msg.name || "").trim().slice(0, 16) || "Joueur";
    const taken = Object.values(s.names);
    let n = 2;
    const base = name;
    while (taken.includes(name)) name = `${base} ${n++}`;
    s.names[msg.seat] = name;
    return s;
  }

  if (msg.type === "newGame") {
    const fresh = initPresidentCards(s.seats, s.names);
    return fresh;
  }

  if (msg.type === "play") {
    const check = checkPlay(state, msg.seat, msg.ids);
    if (!check.ok) return state;
    const cards = check.cards;
    s.hands[msg.seat] = state.hands[msg.seat].filter((c) => !msg.ids.includes(c.id));
    s.actionId = state.actionId + 1;
    s.lastAction = { id: s.actionId, type: "play", seat: msg.seat, cards, clear: cards[0].p === TWO };
    s.pile = { cards, p: cards[0].p, n: cards.length, by: msg.seat };
    const out = s.hands[msg.seat].length === 0;
    if (out && finishPlayer(s, msg.seat)) return s;
    if (cards[0].p === TWO) {
      // A 2 clears the table; the same player leads again (or the next one if they're out).
      endTrick(s, out ? nextActive(s, msg.seat) : msg.seat);
      return s;
    }
    // Everyone else already out/passed? Then the trick is theirs.
    s.turn = nextActive(s, msg.seat, true) ?? msg.seat;
    const others = s.seats.filter((x) => s.hands[x].length > 0 && x !== msg.seat);
    if (others.length > 0 && others.every((x) => s.passed.includes(x))) endTrick(s, out ? nextActive(s, msg.seat) : msg.seat);
    return s;
  }

  if (msg.type === "pass") {
    if (s.phase !== "play" || s.turn !== msg.seat || !s.pile) return state;
    s.passed.push(msg.seat);
    s.actionId = state.actionId + 1;
    s.lastAction = { id: s.actionId, type: "pass", seat: msg.seat };
    const by = s.pile.by;
    const live = s.seats.filter((x) => s.hands[x].length > 0 && x !== by);
    if (live.every((x) => s.passed.includes(x))) {
      endTrick(s, s.hands[by].length > 0 ? by : nextActive(s, by));
    } else {
      s.turn = nextActive(s, msg.seat, true);
    }
    return s;
  }

  if (msg.type === "nextRound") {
    if (state.phase !== "roundEnd") return state;
    const seats = s.seats;
    const order = state.finished; // president … trou
    const hands = dealRound(seats);
    const total = seats.length;
    const exchange = [];
    const swaps = total >= 4 ? [2, 1] : [1]; // president/trou swap 2, vice/vice swap 1 (only 1 pair with 3 players)
    swaps.forEach((n, k) => {
      const hi = order[k];
      const lo = order[total - 1 - k];
      if (hi === lo) return;
      const best = [...hands[lo]].sort((a, b) => b.p - a.p || b.s - a.s).slice(0, n);
      hands[lo] = hands[lo].filter((c) => !best.some((b) => b.id === c.id));
      hands[hi] = [...hands[hi], ...best].sort(byPower);
      exchange.push({ seat: hi, to: lo, n, got: best });
    });
    s.hands = hands;
    s.exchange = exchange;
    s.phase = exchange.length ? "exchange" : "play";
    s.pile = null;
    s.passed = [];
    s.finished = [];
    s.roundNo = state.roundNo + 1;
    s.turn = order[total - 1]; // the Trou opens
    s.lastAction = null;
    return s;
  }

  if (msg.type === "give") {
    if (state.phase !== "exchange") return state;
    const ex = state.exchange.find((e) => e.seat === msg.seat);
    if (!ex || msg.ids.length !== ex.n || new Set(msg.ids).size !== ex.n) return state;
    const cards = msg.ids.map((id) => state.hands[msg.seat].find((c) => c.id === id));
    if (cards.some((c) => !c)) return state;
    s.hands[msg.seat] = state.hands[msg.seat].filter((c) => !msg.ids.includes(c.id)).sort(byPower);
    s.hands[ex.to] = [...state.hands[ex.to], ...cards].sort(byPower);
    s.exchange = state.exchange.filter((e) => e !== ex);
    if (s.exchange.length === 0) s.phase = "play";
    return s;
  }
  return state;
}

/** Bot decision for `seat`: returns a reducer message, or null if nothing to do. */
export function aiAct(state, seat) {
  if (state.phase === "exchange") {
    const ex = state.exchange.find((e) => e.seat === seat);
    if (!ex) return null;
    const worst = [...state.hands[seat]].sort(byPower).slice(0, ex.n); // give the weakest cards
    return { type: "give", seat, ids: worst.map((c) => c.id) };
  }
  if (state.phase !== "play" || state.turn !== seat) return null;
  const plays = legalPlays(state, seat);
  const hand = state.hands[seat];
  const rankOf = (ids) => hand.find((c) => c.id === ids[0]).p;
  if (plays.length === 0) return state.pile ? { type: "pass", seat } : null;
  const leadingBy = plays;
  if (!state.pile) {
    // Lead: shed the lowest rank, as many copies as possible (not 2s unless forced).
    const nonTwo = leadingBy.filter((ids) => rankOf(ids) !== TWO);
    const pool = nonTwo.length ? nonTwo : leadingBy;
    const minP = Math.min(...pool.map(rankOf));
    const best = pool.filter((ids) => rankOf(ids) === minP).sort((a, b) => b.length - a.length)[0];
    return { type: "play", seat, ids: best };
  }
  const sorted = [...plays].sort((a, b) => rankOf(a) - rankOf(b));
  const cheapest = sorted[0];
  const othersLow = Math.min(...state.seats.filter((x) => x !== seat && state.hands[x].length > 0).map((x) => state.hands[x].length));
  if (rankOf(cheapest) === TWO) {
    // Keep the 2 for later unless the hand is nearly empty or someone is about to go out.
    if (hand.length > 3 && othersLow > 2) return { type: "pass", seat };
  }
  // Don't burn a very high card on a low pile when the hand is big and a pass is cheap.
  if (rankOf(cheapest) >= 10 && state.pile.p <= 4 && hand.length > 6 && othersLow > 3) return { type: "pass", seat };
  return { type: "play", seat, ids: cheapest };
}
