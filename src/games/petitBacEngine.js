import { CATEGORIES, DRAWABLE_LETTERS, WORDS } from "./petitBacWords.js";

const ROUND_SECONDS = 60;
const STOP_GRACE_SECONDS = 5;

/** Strips accents so "É"/"È"/"Ê" all compare equal to a plain "E" — the game draws unaccented letters, and a real French word starting with an accented vowel should still count. */
function baseLetter(ch) {
  return (ch || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleUpperCase("fr-FR");
}

function normalizeWord(w) {
  return (w || "")
    .trim()
    .toLocaleLowerCase("fr-FR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Checks an answer against the category's own curated word list (exact match,
 * accent/case-insensitive). This is the strongest signal: a hit here means the
 * word both exists and genuinely belongs to this category.
 */
export function inCategoryList(categoryId, letter, answer) {
  const list = WORDS[categoryId]?.[letter] || [];
  const target = normalizeWord(answer);
  return list.some((w) => normalizeWord(w) === target);
}

export function drawLetter(excludeRecent = []) {
  const pool = DRAWABLE_LETTERS.filter((l) => !excludeRecent.includes(l));
  const usable = pool.length > 0 ? pool : DRAWABLE_LETTERS;
  return usable[Math.floor(Math.random() * usable.length)];
}

export function initPetitBacState(seats, totalRounds = 5, initialNames = {}) {
  return {
    seats,
    totalRounds,
    round: 1,
    usedLetters: [],
    letter: null,
    phase: "ready", // ready | playing | reveal | roundEnd | gameOver
    names: { ...initialNames }, // seat -> pseudo string, falls back to a default label when absent
    answers: {}, // seat -> { categoryId: string }
    validity: {}, // seat -> { categoryId: boolean }  (auto-suggested from the word list, then adjustable)
    reviewHints: {}, // seat -> { categoryId: 'real-word' }  (soft hint shown during reveal, never gates anything)
    scores: {}, // seat -> { categoryId: number }
    totals: Object.fromEntries(seats.map((s) => [s, 0])),
    deadline: null, // epoch ms — when the round auto-ends
    stoppedBy: null,
  };
}

function emptyAnswers(seats) {
  return Object.fromEntries(seats.map((s) => [s, Object.fromEntries(CATEGORIES.map((c) => [c.id, ""]))]));
}

/**
 * Builds validity + review hints for the just-ended round, optionally backed
 * by a full French dictionary (the same one Scrabble uses) to tell "not a
 * real word at all" apart from "a real word, just not one we have filed under
 * this category" — the second case still defaults to invalid (we can't
 * confirm it fits the category) but is flagged differently so a human
 * reviewer knows it's worth a second look rather than obvious nonsense. Note
 * the dictionary excludes proper nouns (it's the Scrabble word list), so it
 * only ever helps for the common-noun categories (Animal, Fruit ou légume,
 * Métier, Objet) — for Prénom/Pays ou ville/Marque, the category list is the
 * only signal there is, same as a human judging by hand would need to know.
 */
function computeValidityWith(state, dictionary) {
  const validity = {};
  const reviewHints = {};
  state.seats.forEach((s) => {
    validity[s] = {};
    reviewHints[s] = {};
    CATEGORIES.forEach((c) => {
      const ans = (state.answers[s]?.[c.id] || "").trim();
      if (!ans || ans.length < 2 || baseLetter(ans[0]) !== state.letter) {
        validity[s][c.id] = false;
        return;
      }
      if (inCategoryList(c.id, state.letter, ans)) {
        validity[s][c.id] = true;
        return;
      }
      validity[s][c.id] = false;
      if (dictionary && dictionary.has(normalizeWord(ans).toUpperCase())) {
        reviewHints[s][c.id] = "real-word";
      }
    });
  });
  return { validity, reviewHints };
}

function computeScores(state) {
  const scores = {};
  state.seats.forEach((s) => (scores[s] = {}));
  CATEGORIES.forEach((c) => {
    // group valid answers by normalized text to detect duplicates
    const normalizedBySeat = {};
    state.seats.forEach((s) => {
      if (state.validity[s]?.[c.id]) {
        normalizedBySeat[s] = normalizeWord(state.answers[s][c.id]);
      }
    });
    const counts = {};
    Object.values(normalizedBySeat).forEach((v) => (counts[v] = (counts[v] || 0) + 1));
    state.seats.forEach((s) => {
      if (!(s in normalizedBySeat)) {
        scores[s][c.id] = 0;
      } else {
        scores[s][c.id] = counts[normalizedBySeat[s]] === 1 ? 2 : 1;
      }
    });
  });
  return scores;
}

/**
 * message shapes:
 * { type:'startRound' }
 * { type:'setAnswer', seat, categoryId, value }
 * { type:'setName', seat, name }       — pick a display name/pseudo, any time
 * { type:'stop', seat }               — a player who filled everything asks to end early
 * { type:'timeUp' }                    — deadline elapsed (any client can dispatch this; idempotent)
 * { type:'toggleValidity', seat, categoryId }  — anyone can correct the auto-suggestion during reveal
 * { type:'nextRound' }
 *
 * `dictionary`, if provided, is a Set of uppercase, accent-free French words
 * (the same one Scrabble uses) — used only as a secondary "is this at least a
 * real word" hint. It never gates anything by itself; the category word list
 * is what decides auto-validity.
 */
export function createPetitBacReducer(dictionary) {
  return function petitBacReducer(state, msg) {
    if (msg.type === "setName") {
      const names = { ...(state.names || {}), [msg.seat]: msg.name };
      return { ...state, names };
    }

    if (msg.type === "startRound") {
      if (state.phase !== "ready") return state;
      const letter = drawLetter(state.usedLetters.slice(-Math.max(0, DRAWABLE_LETTERS.length - 4)));
      return {
        ...state,
        letter,
        usedLetters: [...state.usedLetters, letter],
        phase: "playing",
        answers: emptyAnswers(state.seats),
        validity: {},
        reviewHints: {},
        scores: {},
        deadline: Date.now() + ROUND_SECONDS * 1000,
        stoppedBy: null,
      };
    }

    if (msg.type === "setAnswer") {
      if (state.phase !== "playing") return state;
      const answers = { ...state.answers, [msg.seat]: { ...state.answers[msg.seat], [msg.categoryId]: msg.value } };
      return { ...state, answers };
    }

    if (msg.type === "stop") {
      if (state.phase !== "playing" || state.stoppedBy) return state;
      const graceDeadline = Date.now() + STOP_GRACE_SECONDS * 1000;
      return { ...state, stoppedBy: msg.seat, deadline: Math.min(state.deadline, graceDeadline) };
    }

    if (msg.type === "timeUp") {
      if (state.phase !== "playing") return state;
      if (Date.now() < state.deadline) return state;
      const { validity, reviewHints } = computeValidityWith(state, dictionary);
      const next = { ...state, phase: "reveal", validity, reviewHints };
      return { ...next, scores: computeScores(next) };
    }

    if (msg.type === "toggleValidity") {
      if (state.phase !== "reveal") return state;
      const validity = { ...state.validity, [msg.seat]: { ...state.validity[msg.seat], [msg.categoryId]: !state.validity[msg.seat][msg.categoryId] } };
      const next = { ...state, validity };
      return { ...next, scores: computeScores(next) };
    }

    if (msg.type === "nextRound") {
      if (state.phase !== "reveal") return state;
      const totals = { ...state.totals };
      state.seats.forEach((s) => {
        totals[s] += Object.values(state.scores[s] || {}).reduce((a, b) => a + b, 0);
      });
      const isLastRound = state.round >= state.totalRounds;
      return {
        ...state,
        totals,
        round: isLastRound ? state.round : state.round + 1,
        phase: isLastRound ? "gameOver" : "ready",
        letter: null,
        answers: {},
        validity: {},
        reviewHints: {},
        scores: {},
        deadline: null,
        stoppedBy: null,
      };
    }

    return state;
  };
}
