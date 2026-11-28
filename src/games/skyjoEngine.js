export function buildDeck() {
  const deck = [];
  const push = (v, n) => {
    for (let i = 0; i < n; i++) deck.push(v);
  };
  push(-2, 5);
  push(-1, 10);
  push(0, 15);
  for (let v = 1; v <= 12; v++) push(v, 10);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.map((value) => ({ value, faceUp: false }));
}

export function cardColor(value) {
  if (value <= -1) return { bg: "#1e3a8a", fg: "#fff" };
  if (value === 0) return { bg: "#38bdf8", fg: "#06283a" };
  if (value <= 4) return { bg: "#22c55e", fg: "#053a1a" };
  if (value <= 8) return { bg: "#facc15", fg: "#3a2c05" };
  return { bg: "#ef4444", fg: "#fff" };
}

function dealNewRound(seats) {
  const deck = buildDeck();
  const grids = {};
  seats.forEach((s) => {
    grids[s] = Array.from({ length: 12 }, () => ({ value: deck.pop().value, faceUp: false }));
  });
  const discard = [{ ...deck.pop(), faceUp: true }];
  return {
    deck,
    discard,
    grids,
    phase: "reveal",
    revealIdx: 0,
    revealCount: 0,
    currentIdx: 0,
    subphase: "need-draw",
    drawnCard: null,
    finalTriggerIdx: null,
    remainingTurns: 0,
    lastRoundScores: null,
  };
}

export function computeRoundScores(seats, grids, finalTriggerIdx) {
  const scores = seats.map((s) => {
    const grid = grids[s];
    let total = 0;
    for (let c = 0; c < 4; c++) {
      const col = [grid[c], grid[c + 4], grid[c + 8]];
      const vals = col.map((k) => k.value);
      total += vals[0] === vals[1] && vals[1] === vals[2] ? 0 : vals.reduce((a, b) => a + b, 0);
    }
    return total;
  });
  const min = Math.min(...scores);
  if (finalTriggerIdx != null && scores[finalTriggerIdx] !== min) {
    scores[finalTriggerIdx] *= 2;
  }
  return scores;
}

export function initSkyjoState(seats) {
  return { seats, ...dealNewRound(seats), totals: Object.fromEntries(seats.map((s) => [s, 0])) };
}

function reshuffleIfNeeded(deck, discard) {
  if (deck.length > 0) return { deck, discard };
  const top = discard[discard.length - 1];
  let rest = discard.slice(0, -1).map((c) => ({ ...c, faceUp: false }));
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return { deck: rest, discard: [top] };
}

function endTurn(state) {
  const finishedIdx = state.currentIdx;
  const finishedSeat = state.seats[finishedIdx];
  const fullyRevealed = state.grids[finishedSeat].every((c) => c.faceUp);

  let nextFinalIdx = state.finalTriggerIdx;
  let nextRemaining = state.remainingTurns;

  if (fullyRevealed && state.finalTriggerIdx === null) {
    nextFinalIdx = finishedIdx;
    nextRemaining = state.seats.length - 1;
  } else if (state.finalTriggerIdx !== null) {
    nextRemaining = state.remainingTurns - 1;
  }

  let next = { ...state, drawnCard: null, subphase: "need-draw" };

  if (state.finalTriggerIdx !== null && nextRemaining <= 0) {
    const scores = computeRoundScores(state.seats, state.grids, nextFinalIdx);
    const totals = { ...state.totals };
    state.seats.forEach((s, i) => (totals[s] += scores[i]));
    const lastRoundScores = Object.fromEntries(state.seats.map((s, i) => [s, scores[i]]));
    const gameOver = Object.values(totals).some((v) => v >= 100);
    return { ...next, totals, lastRoundScores, finalTriggerIdx: null, remainingTurns: 0, phase: gameOver ? "gameOver" : "roundEnd" };
  }

  return { ...next, finalTriggerIdx: nextFinalIdx, remainingTurns: nextRemaining, currentIdx: (finishedIdx + 1) % state.seats.length };
}

/**
 * message shapes:
 * { type:'flipDuringReveal', seat, cardIdx }
 * { type:'drawFromDeck', seat }
 * { type:'drawFromDiscard', seat }
 * { type:'placeDrawn', seat, cardIdx }
 * { type:'discardAndFlip', seat }
 * { type:'flipOwnCard', seat, cardIdx }
 * { type:'nextRound' }
 */
export function skyjoReducer(state, msg) {
  const seatIdx = state.seats.indexOf(msg.seat);

  if (msg.type === "flipDuringReveal") {
    if (state.phase !== "reveal" || seatIdx !== state.revealIdx) return state;
    const card = state.grids[msg.seat][msg.cardIdx];
    if (card.faceUp) return state;
    const grid = state.grids[msg.seat].map((c, ci) => (ci === msg.cardIdx ? { ...c, faceUp: true } : c));
    const grids = { ...state.grids, [msg.seat]: grid };
    const nextCount = state.revealCount + 1;
    if (nextCount === 2) {
      if (state.revealIdx + 1 < state.seats.length) {
        return { ...state, grids, revealIdx: state.revealIdx + 1, revealCount: 0 };
      }
      const sums = state.seats.map((s) => grids[s].filter((c) => c.faceUp).reduce((a, c) => a + c.value, 0));
      const starter = sums.indexOf(Math.max(...sums));
      return { ...state, grids, phase: "turn", currentIdx: starter };
    }
    return { ...state, grids, revealCount: nextCount };
  }

  if (msg.type === "drawFromDeck") {
    if (state.phase !== "turn" || seatIdx !== state.currentIdx || state.subphase !== "need-draw") return state;
    const { deck, discard } = reshuffleIfNeeded(state.deck, state.discard);
    const newDeck = [...deck];
    const card = newDeck.pop();
    return { ...state, deck: newDeck, discard, drawnCard: { value: card.value, from: "deck" }, subphase: "has-card" };
  }

  if (msg.type === "drawFromDiscard") {
    if (state.phase !== "turn" || seatIdx !== state.currentIdx || state.subphase !== "need-draw") return state;
    if (state.discard.length === 0) return state;
    const discard = [...state.discard];
    const card = discard.pop();
    return { ...state, discard, drawnCard: { value: card.value, from: "discard" }, subphase: "has-card" };
  }

  if (msg.type === "placeDrawn") {
    if (state.phase !== "turn" || seatIdx !== state.currentIdx || state.subphase !== "has-card" || !state.drawnCard) return state;
    const oldCard = state.grids[msg.seat][msg.cardIdx];
    const discard = [...state.discard, { value: oldCard.value, faceUp: true }];
    const grid = state.grids[msg.seat].map((c, ci) => (ci === msg.cardIdx ? { value: state.drawnCard.value, faceUp: true } : c));
    const grids = { ...state.grids, [msg.seat]: grid };
    return endTurn({ ...state, grids, discard });
  }

  if (msg.type === "discardAndFlip") {
    if (state.phase !== "turn" || seatIdx !== state.currentIdx || state.subphase !== "has-card" || !state.drawnCard || state.drawnCard.from !== "deck") return state;
    const discard = [...state.discard, { value: state.drawnCard.value, faceUp: true }];
    return { ...state, discard, subphase: "must-flip" };
  }

  if (msg.type === "flipOwnCard") {
    if (state.phase !== "turn" || seatIdx !== state.currentIdx || state.subphase !== "must-flip") return state;
    const card = state.grids[msg.seat][msg.cardIdx];
    if (card.faceUp) return state;
    const grid = state.grids[msg.seat].map((c, ci) => (ci === msg.cardIdx ? { ...c, faceUp: true } : c));
    const grids = { ...state.grids, [msg.seat]: grid };
    return endTurn({ ...state, grids });
  }

  if (msg.type === "nextRound") {
    if (state.phase !== "roundEnd") return state;
    return { ...state, ...dealNewRound(state.seats), totals: state.totals };
  }

  return state;
}

/**
 * Decides the AI's next move for whatever phase/subphase the game is
 * currently in. Returns a message ready to dispatch, or null if it's not
 * this seat's turn to act in a way the AI needs to decide (shouldn't happen
 * if only called when it genuinely is this seat's turn).
 */
export function aiSkyjoAction(state, seat) {
  const grid = state.grids[seat];
  const unrevealed = grid.map((c, i) => i).filter((i) => !grid[i].faceUp);

  if (state.phase === "reveal") {
    const idx = unrevealed[Math.floor(Math.random() * unrevealed.length)];
    return { type: "flipDuringReveal", seat, cardIdx: idx };
  }

  if (state.phase !== "turn") return null;

  if (state.subphase === "need-draw") {
    const topDiscard = state.discard[state.discard.length - 1]?.value;
    if (topDiscard !== undefined && topDiscard <= 3) return { type: "drawFromDiscard", seat };
    return { type: "drawFromDeck", seat };
  }

  if (state.subphase === "has-card") {
    const drawnValue = state.drawnCard.value;
    // Replace the worst known (face-up) card if the drawn one is clearly better.
    const faceUpWorst = grid.reduce((worst, c, i) => (c.faceUp && (worst === -1 || c.value > grid[worst].value) ? i : worst), -1);
    if (faceUpWorst !== -1 && drawnValue < grid[faceUpWorst].value) {
      return { type: "placeDrawn", seat, cardIdx: faceUpWorst };
    }
    if (state.drawnCard.from === "deck" && unrevealed.length > 0) {
      return { type: "discardAndFlip", seat };
    }
    // Drew from the discard pile and it doesn't improve anything known — still
    // has to place it somewhere; pick a still-hidden slot as the least-bad option.
    const idx = unrevealed.length > 0 ? unrevealed[0] : faceUpWorst !== -1 ? faceUpWorst : 0;
    return { type: "placeDrawn", seat, cardIdx: idx };
  }

  if (state.subphase === "must-flip") {
    const idx = unrevealed[Math.floor(Math.random() * unrevealed.length)];
    return { type: "flipOwnCard", seat, cardIdx: idx };
  }

  return null;
}
