import { CARDS, isMatch, clueLeaks } from "./timesUpCards.js";

export const TURN_SECONDS = 30;
export const ROUND_NAMES = ["Décris librement", "Un seul mot", "Mime !"];
export const DECK_SIZE = 18;

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const uniqueName = (names, wanted) => {
  let name = String(wanted || "").trim().slice(0, 16) || "Joueur";
  const base = name;
  let n = 2;
  while (Object.values(names).includes(name)) name = `${base} ${n++}`;
  return name;
};

export function drawDeck(size = DECK_SIZE, rnd = Math.random) {
  return shuffle(CARDS.map((c) => c.id), rnd).slice(0, size);
}

// ======================= Salon privé : chacun son appareil =======================
// A describer rotates each turn; everyone else types guesses. First correct guess scores
// for the guesser AND the describer.
export function initTeamGame(seats, names = {}, rnd = Math.random) {
  const deck = drawDeck(DECK_SIZE, rnd);
  return {
    mode: "team",
    seats,
    names: { ...names },
    deck,
    pile: shuffle(deck, rnd),
    round: 1,
    describer: seats[0],
    phase: "ready", // ready | turn | roundEnd | over
    turnId: 0,
    clue: "",
    scores: Object.fromEntries(seats.map((s) => [s, 0])),
    roundScores: Object.fromEntries(seats.map((s) => [s, 0])),
    lastFound: null,
    actionId: 0,
  };
}

export function teamReducer(state, msg, rnd = Math.random) {
  if (!state) return state;
  const s = { ...state, names: { ...state.names }, scores: { ...state.scores }, roundScores: { ...state.roundScores } };
  switch (msg.type) {
    case "setName":
      if (!s.seats.includes(msg.seat) || s.names[msg.seat] !== undefined) return state;
      s.names[msg.seat] = uniqueName(s.names, msg.name);
      return s;
    case "newGame":
      return initTeamGame(s.seats, s.names, rnd);
    case "startTurn":
      if (s.phase !== "ready" || msg.seat !== s.describer) return state;
      s.phase = "turn";
      s.turnId = state.turnId + 1;
      s.clue = "";
      s.lastFound = null;
      return s;
    case "clue": {
      if (s.phase !== "turn" || msg.seat !== s.describer || s.round === 3) return state;
      let text = String(msg.text || "").slice(0, 120);
      if (s.round === 2) text = text.trim().split(/\s+/)[0] || "";
      s.clue = text;
      return s;
    }
    case "guess": {
      if (s.phase !== "turn" || msg.seat === s.describer || !s.seats.includes(msg.seat)) return state;
      const card = CARDS[s.pile[0]];
      if (!isMatch(card, msg.text)) return state;
      s.scores[msg.seat] += 1;
      s.scores[s.describer] += 1;
      s.roundScores[msg.seat] += 1;
      s.roundScores[s.describer] += 1;
      s.pile = s.pile.slice(1);
      s.clue = "";
      s.actionId = state.actionId + 1;
      s.lastFound = { id: s.actionId, seat: msg.seat, name: card.name };
      if (s.pile.length === 0) s.phase = "roundEnd";
      return s;
    }
    case "skip":
      if (s.phase !== "turn" || msg.seat !== s.describer || s.pile.length < 2) return state;
      s.pile = [...s.pile.slice(1), s.pile[0]];
      s.clue = "";
      return s;
    case "endTurn": {
      if (s.phase !== "turn" || msg.turnId !== s.turnId) return state;
      s.phase = "ready";
      s.clue = "";
      s.describer = s.seats[(s.seats.indexOf(s.describer) + 1) % s.seats.length];
      return s;
    }
    case "nextRound":
      if (s.phase !== "roundEnd") return state;
      if (s.round >= 3) {
        s.phase = "over";
        return s;
      }
      s.round = state.round + 1;
      s.pile = shuffle(s.deck, rnd);
      s.roundScores = Object.fromEntries(s.seats.map((x) => [x, 0]));
      s.phase = "ready";
      s.describer = s.seats[(s.seats.indexOf(s.describer) + 1) % s.seats.length];
      s.lastFound = null;
      return s;
    default:
      return state;
  }
}

// ======================= Contre l'ordi : tu devines, l'ordi te souffle les indices =======================
export function initSoloGame(names = {}, rnd = Math.random) {
  const deck = drawDeck(DECK_SIZE, rnd);
  return {
    mode: "solo",
    names: { A: "Toi", B: "L'ordi", ...names },
    deck,
    pile: shuffle(deck, rnd),
    round: 1,
    turn: "A",
    phase: "ready", // ready | turn | bot | roundEnd | over
    turnId: 0,
    scores: { A: 0, B: 0 },
    roundScores: { A: 0, B: 0 },
    lastFound: null,
    botLast: null,
    actionId: 0,
  };
}

export function clueFor(card, round) {
  return round === 1 ? card.c1 : round === 2 ? card.c2 : card.c3;
}

/** How many cards the computer finds during its 30 s (it gets better each round: it "remembers"). */
export function botCount(round, pileLen, rnd = Math.random) {
  const attempts = [5, 7, 9][round - 1];
  const p = [0.55, 0.72, 0.82][round - 1];
  let k = 0;
  for (let i = 0; i < attempts; i++) if (rnd() < p) k++;
  return Math.min(k, pileLen);
}

export function soloReducer(state, msg, rnd = Math.random) {
  if (!state) return state;
  const s = { ...state, scores: { ...state.scores }, roundScores: { ...state.roundScores } };
  switch (msg.type) {
    case "newGame":
      return initSoloGame(s.names, rnd);
    case "startTurn":
      if (s.phase !== "ready") return state;
      s.phase = "turn";
      s.turnId = state.turnId + 1;
      s.lastFound = null;
      return s;
    case "guess": {
      if (s.phase !== "turn") return state;
      const card = CARDS[s.pile[0]];
      if (!isMatch(card, msg.text)) return state;
      s.scores.A += 1;
      s.roundScores.A += 1;
      s.pile = s.pile.slice(1);
      s.actionId = state.actionId + 1;
      s.lastFound = { id: s.actionId, name: card.name };
      if (s.pile.length === 0) s.phase = "roundEnd";
      return s;
    }
    case "skip":
      if (s.phase !== "turn" || s.pile.length < 2) return state;
      s.pile = [...s.pile.slice(1), s.pile[0]];
      return s;
    case "endTurn":
      if (s.phase !== "turn" || msg.turnId !== s.turnId) return state;
      s.phase = "bot";
      return s;
    case "botTurn": {
      if (s.phase !== "bot") return state;
      const k = Math.min(msg.count | 0, s.pile.length);
      const found = s.pile.slice(0, k).map((id) => CARDS[id].name);
      s.pile = s.pile.slice(k);
      s.scores.B += k;
      s.roundScores.B += k;
      s.botLast = found;
      s.actionId = state.actionId + 1;
      s.phase = s.pile.length === 0 ? "roundEnd" : "ready";
      return s;
    }
    case "nextRound":
      if (s.phase !== "roundEnd") return state;
      if (s.round >= 3) {
        s.phase = "over";
        return s;
      }
      s.round = state.round + 1;
      s.pile = shuffle(s.deck, rnd);
      s.roundScores = { A: 0, B: 0 };
      s.phase = "ready";
      s.botLast = null;
      s.lastFound = null;
      return s;
    default:
      return state;
  }
}

export { clueLeaks };
