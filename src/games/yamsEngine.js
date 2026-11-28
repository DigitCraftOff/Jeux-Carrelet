// Yam's — real dice game (5 dice, 3 rolls, 13 rounds, upper bonus 35 at 63).
export const UPPER = [
  { id: "un", label: "Un", pip: 1 },
  { id: "deux", label: "Deux", pip: 2 },
  { id: "trois", label: "Trois", pip: 3 },
  { id: "quatre", label: "Quatre", pip: 4 },
  { id: "cinq", label: "Cinq", pip: 5 },
  { id: "six", label: "Six", pip: 6 },
];
export const LOWER = [
  { id: "brelan", label: "Brelan" },
  { id: "carre", label: "Carré" },
  { id: "full", label: "Full (25)" },
  { id: "petite", label: "Petite suite (30)" },
  { id: "grande", label: "Grande suite (40)" },
  { id: "yams", label: "Yam's (50)" },
  { id: "chance", label: "Chance" },
];
export const ALL = [...UPPER, ...LOWER];

export function suggestions(dice) {
  const counts = {};
  dice.forEach((d) => (counts[d] = (counts[d] || 0) + 1));
  const sum = dice.reduce((a, b) => a + b, 0);
  const cv = Object.values(counts);
  const hasN = (n) => cv.some((c) => c >= n);
  const sug = {};
  UPPER.forEach((u) => (sug[u.id] = (counts[u.pip] || 0) * u.pip));
  sug.brelan = hasN(3) ? sum : 0;
  sug.carre = hasN(4) ? sum : 0;
  sug.yams = hasN(5) ? 50 : 0;
  const sc = cv.slice().sort((a, b) => b - a);
  sug.full = Object.keys(counts).length === 2 && sc[0] === 3 && sc[1] === 2 ? 25 : 0;
  const d = Object.keys(counts).map(Number).sort((a, b) => a - b);
  const run = (len) => {
    let r = 1;
    if (len === 1) return true;
    for (let i = 1; i < d.length; i++) {
      r = d[i] === d[i - 1] + 1 ? r + 1 : 1;
      if (r >= len) return true;
    }
    return false;
  };
  const grande = d.length === 5 && run(5);
  sug.grande = grande ? 40 : 0;
  sug.petite = !grande && run(4) ? 30 : 0;
  sug.chance = sum;
  return sug;
}

export function totals(sheet) {
  const upper = UPPER.reduce((a, c) => a + (sheet[c.id] || 0), 0);
  const bonus = upper >= 63 ? 35 : 0;
  const lower = LOWER.reduce((a, c) => a + (sheet[c.id] || 0), 0);
  return { upper, bonus, lower, total: upper + bonus + lower };
}

export function initYams(seats, names = {}) {
  return {
    seats,
    names: { ...names },
    sheets: Object.fromEntries(seats.map((s) => [s, Object.fromEntries(ALL.map((c) => [c.id, null]))])),
    turn: seats[0],
    round: 1,
    dice: [1, 1, 1, 1, 1],
    held: [false, false, false, false, false],
    rollsLeft: 3,
    phase: "play", // play | over
    lastAction: null,
    actionId: 0,
  };
}

export const rollDice = (rnd = Math.random) => Array.from({ length: 5 }, () => 1 + Math.floor(rnd() * 6));

export function yamsReducer(state, msg) {
  if (!state) return state;
  const s = { ...state, names: { ...state.names } };
  if (msg.type === "setName") {
    if (!s.seats.includes(msg.seat) || s.names[msg.seat] !== undefined) return state;
    let name = String(msg.name || "").trim().slice(0, 16) || "Joueur";
    const base = name;
    let n = 2;
    while (Object.values(s.names).includes(name)) name = `${base} ${n++}`;
    s.names[msg.seat] = name;
    return s;
  }
  if (msg.type === "newGame") return initYams(s.seats, s.names);
  if (s.phase !== "play" || msg.seat !== s.turn) return state;
  if (msg.type === "roll") {
    if (s.rollsLeft <= 0 || !Array.isArray(msg.values) || msg.values.length !== 5) return state;
    const first = s.rollsLeft === 3;
    s.dice = s.dice.map((d, i) => (!first && s.held[i] ? d : Math.min(6, Math.max(1, msg.values[i] | 0))));
    if (first) s.held = [false, false, false, false, false];
    s.rollsLeft -= 1;
    s.actionId = state.actionId + 1;
    s.lastAction = { id: s.actionId, type: "roll", seat: msg.seat };
    return s;
  }
  if (msg.type === "rollKeep") {
    if (s.rollsLeft <= 0 || s.rollsLeft === 3) return state;
    s.held = [0, 1, 2, 3, 4].map((i) => !!((msg.mask >> i) & 1));
    s.dice = s.dice.map((d, i) => (s.held[i] ? d : Math.min(6, Math.max(1, msg.values[i] | 0))));
    s.rollsLeft -= 1;
    s.actionId = state.actionId + 1;
    s.lastAction = { id: s.actionId, type: "roll", seat: msg.seat };
    return s;
  }
  if (msg.type === "hold") {
    if (s.rollsLeft === 3 || s.rollsLeft === 0) return state;
    s.held = s.held.map((h, i) => (i === msg.i ? !h : h));
    return s;
  }
  if (msg.type === "score") {
    if (s.rollsLeft === 3 || state.sheets[msg.seat][msg.catId] !== null || !ALL.some((c) => c.id === msg.catId)) return state;
    const value = suggestions(s.dice)[msg.catId];
    s.sheets = { ...s.sheets, [msg.seat]: { ...s.sheets[msg.seat], [msg.catId]: value } };
    s.actionId = state.actionId + 1;
    s.lastAction = { id: s.actionId, type: "score", seat: msg.seat, catId: msg.catId, value };
    const idx = s.seats.indexOf(msg.seat);
    const nextIdx = (idx + 1) % s.seats.length;
    if (nextIdx === 0) s.round = state.round + 1;
    if (s.round > 13) {
      s.phase = "over";
      return s;
    }
    s.turn = s.seats[nextIdx];
    s.rollsLeft = 3;
    s.held = [false, false, false, false, false];
    return s;
  }
  return state;
}

// ---------- Bot ----------
const PAR = { un: 2.2, deux: 4.5, trois: 7, quatre: 9.5, cinq: 12, six: 15, brelan: 14, carre: 8, full: 9, petite: 14, grande: 11, yams: 5, chance: 22 };

function bestGain(sheet, dice) {
  const sug = suggestions(dice);
  let best = -Infinity;
  let cat = null;
  ALL.forEach((c) => {
    if (sheet[c.id] !== null) return;
    // Zeroing a cell costs its par, scoring gains the difference.
    const gain = sug[c.id] - PAR[c.id] + (sug[c.id] > 0 && c.pip && sug[c.id] >= c.pip * 3 ? 3 : 0);
    if (gain > best) { best = gain; cat = c.id; }
  });
  return { gain: best, cat };
}

export function aiAct(state, seat, rnd = Math.random) {
  if (state.phase !== "play" || state.turn !== seat) return null;
  const sheet = state.sheets[seat];
  if (state.rollsLeft === 3) return { type: "roll", seat, values: rollDice(rnd) };
  const here = bestGain(sheet, state.dice);
  if (state.rollsLeft === 0) return { type: "score", seat, catId: here.cat };
  // Pick the keep-mask with the best expected gain after one more roll.
  let bestMask = -1;
  let bestEv = here.gain + 0.01; // standing pat as baseline
  for (let mask = 0; mask < 31; mask++) { // mask 31 = keep all = stand pat
    let ev = 0;
    const N = state.rollsLeft >= 2 ? 36 : 48;
    for (let k = 0; k < N; k++) {
      const d = state.dice.map((v, i) => ((mask >> i) & 1 ? v : 1 + Math.floor(rnd() * 6)));
      ev += bestGain(sheet, d).gain;
    }
    ev /= N;
    if (ev > bestEv) { bestEv = ev; bestMask = mask; }
  }
  if (bestMask < 0) return { type: "score", seat, catId: here.cat };
  // Convert to hold toggles on the next calls: set `held` to match mask via a combined roll.
  return { type: "rollKeep", seat, mask: bestMask, values: rollDice(rnd) };
}
