const ROWS = 6;
const COLS = 7;

export function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

export function validCols(board) {
  return Array.from({ length: COLS }, (_, c) => c).filter((c) => board[0][c] === null);
}

export function dropPiece(board, col, symbol) {
  const next = board.map((row) => [...row]);
  for (let r = ROWS - 1; r >= 0; r--) {
    if (!next[r][col]) {
      next[r][col] = symbol;
      return { board: next, row: r };
    }
  }
  return { board: next, row: -1 };
}

export function checkWin(board, symbol) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c <= COLS - 4; c++) if ([0, 1, 2, 3].every((i) => board[r][c + i] === symbol)) return true;
  for (let c = 0; c < COLS; c++) for (let r = 0; r <= ROWS - 4; r++) if ([0, 1, 2, 3].every((i) => board[r + i][c] === symbol)) return true;
  for (let r = 0; r <= ROWS - 4; r++) for (let c = 0; c <= COLS - 4; c++) if ([0, 1, 2, 3].every((i) => board[r + i][c + i] === symbol)) return true;
  for (let r = 3; r < ROWS; r++) for (let c = 0; c <= COLS - 4; c++) if ([0, 1, 2, 3].every((i) => board[r - i][c + i] === symbol)) return true;
  return false;
}

export function winningCells(board, symbol) {
  const check = (cells, coords) => (cells.every((c) => c === symbol) ? coords : null);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c <= COLS - 4; c++) {
      const res = check([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]], [[r, c], [r, c + 1], [r, c + 2], [r, c + 3]]);
      if (res) return res;
    }
  for (let c = 0; c < COLS; c++)
    for (let r = 0; r <= ROWS - 4; r++) {
      const res = check([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]], [[r, c], [r + 1, c], [r + 2, c], [r + 3, c]]);
      if (res) return res;
    }
  for (let r = 0; r <= ROWS - 4; r++)
    for (let c = 0; c <= COLS - 4; c++) {
      const res = check([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]], [[r, c], [r + 1, c + 1], [r + 2, c + 2], [r + 3, c + 3]]);
      if (res) return res;
    }
  for (let r = 3; r < ROWS; r++)
    for (let c = 0; c <= COLS - 4; c++) {
      const res = check([board[r][c], board[r - 1][c + 1], board[r - 2][c + 2], board[r - 3][c + 3]], [[r, c], [r - 1, c + 1], [r - 2, c + 2], [r - 3, c + 3]]);
      if (res) return res;
    }
  return null;
}

export function initPuissance4State() {
  return { board: emptyBoard(), turn: "A" }; // A=R(red), B=Y(yellow)
}

/** message: { type:'play', seat, col } */
export function puissance4Reducer(state, msg) {
  if (msg.type !== "play") return state;
  if (checkWin(state.board, "R") || checkWin(state.board, "Y") || validCols(state.board).length === 0) return state;
  if (msg.seat !== state.turn) return state;
  const symbol = state.turn === "A" ? "R" : "Y";
  const { board, row } = dropPiece(state.board, msg.col, symbol);
  if (row === -1) return state; // column full
  return { board, turn: state.turn === "A" ? "B" : "A" };
}
