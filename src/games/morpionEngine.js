const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function winnerOf(board) {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return { symbol: board[a], line: [a, b, c] };
  }
  if (board.every((c) => c)) return { symbol: "draw", line: [] };
  return null;
}

export function initMorpionState() {
  return { board: Array(9).fill(null), turn: "A" }; // A=X, B=O
}

/** message: { type:'play', seat, index } */
export function morpionReducer(state, msg) {
  if (msg.type !== "play") return state;
  if (winnerOf(state.board)) return state;
  if (msg.seat !== state.turn) return state;
  if (state.board[msg.index]) return state;
  const board = [...state.board];
  board[msg.index] = state.turn === "A" ? "X" : "O";
  return { board, turn: state.turn === "A" ? "B" : "A" };
}
