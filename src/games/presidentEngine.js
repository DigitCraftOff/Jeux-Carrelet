export function titleFor(rank, total) {
  if (rank === 0) return "Président";
  if (rank === 1 && total >= 4) return "Vice-Président";
  if (rank === total - 1) return "Trou du Cul";
  if (rank === total - 2 && total >= 4) return "Vice-Trou du Cul";
  return "Neutre";
}

export const TITLE_POINTS = { "Président": 2, "Vice-Président": 1, "Neutre": 0, "Vice-Trou du Cul": -1, "Trou du Cul": -2 };

export function initPresidentState(names) {
  return { names, rounds: [], order: [] };
}

/**
 * message shapes:
 * { type:'pick', name }        — add a player to this round's finishing order
 * { type:'undoOrder' }         — clear the in-progress round's order
 */
export function presidentReducer(state, msg) {
  if (msg.type === "pick") {
    if (state.order.includes(msg.name) || !state.names.includes(msg.name)) return state;
    const newOrder = [...state.order, msg.name];
    if (newOrder.length === state.names.length) {
      return { ...state, rounds: [...state.rounds, { order: newOrder }], order: [] };
    }
    return { ...state, order: newOrder };
  }
  if (msg.type === "undoOrder") {
    return { ...state, order: [] };
  }
  return state;
}
