const SIZE = 10;
const DIRS = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

export function inBounds(r, c) {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}
export function isDark(r, c) {
  return (r + c) % 2 === 1;
}
export function emptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
}
export function initialBoard() {
  const b = emptyBoard();
  for (let r = 0; r < 4; r++) for (let c = 0; c < SIZE; c++) if (isDark(r, c)) b[r][c] = { color: "ai", king: false };
  for (let r = 6; r < 10; r++) for (let c = 0; c < SIZE; c++) if (isDark(r, c)) b[r][c] = { color: "human", king: false };
  return b;
}

export function makeBoardWithRemoved(board, capturedSoFar, originR, originC) {
  const b = board.map((row) => [...row]);
  b[originR][originC] = null;
  capturedSoFar.forEach((p) => {
    b[p.r][p.c] = null;
  });
  return b;
}

export function findCaptureSequences(board, r, c, piece, capturedSoFar = []) {
  const sequences = [];
  const isKing = piece.king;
  if (!isKing) {
    for (const [dr, dc] of DIRS) {
      const er = r + dr,
        ec = c + dc;
      const lr = r + 2 * dr,
        lc = c + 2 * dc;
      if (!inBounds(lr, lc)) continue;
      const enemy = board[er][ec];
      if (!enemy || enemy.color === piece.color) continue;
      if (capturedSoFar.some((p) => p.r === er && p.c === ec)) continue;
      if (board[lr][lc] !== null) continue;
      const newCaptured = [...capturedSoFar, { r: er, c: ec }];
      const willPromote = (piece.color === "human" && lr === 0) || (piece.color === "ai" && lr === SIZE - 1);
      const subPiece = { color: piece.color, king: isKing || willPromote };
      const subSeqs = findCaptureSequences(makeBoardWithRemoved(board, capturedSoFar, r, c), lr, lc, subPiece, newCaptured);
      if (subSeqs.length === 0) {
        sequences.push({ path: [{ r: lr, c: lc }], captured: newCaptured, becameKing: willPromote });
      } else {
        for (const s of subSeqs) sequences.push({ path: [{ r: lr, c: lc }, ...s.path], captured: s.captured, becameKing: s.becameKing || willPromote });
      }
    }
  } else {
    for (const [dr, dc] of DIRS) {
      let rr = r + dr,
        cc = c + dc;
      while (inBounds(rr, cc) && board[rr][cc] === null) {
        rr += dr;
        cc += dc;
      }
      if (!inBounds(rr, cc)) continue;
      const enemy = board[rr][cc];
      if (!enemy || enemy.color === piece.color) continue;
      if (capturedSoFar.some((p) => p.r === rr && p.c === cc)) continue;
      let lr = rr + dr,
        lc = cc + dc;
      const landings = [];
      while (inBounds(lr, lc) && board[lr][lc] === null) {
        landings.push({ r: lr, c: lc });
        lr += dr;
        lc += dc;
      }
      for (const land of landings) {
        const newCaptured = [...capturedSoFar, { r: rr, c: cc }];
        const subSeqs = findCaptureSequences(makeBoardWithRemoved(board, capturedSoFar, r, c), land.r, land.c, piece, newCaptured);
        if (subSeqs.length === 0) {
          sequences.push({ path: [{ r: land.r, c: land.c }], captured: newCaptured, becameKing: false });
        } else {
          for (const s of subSeqs) sequences.push({ path: [land, ...s.path], captured: s.captured, becameKing: s.becameKing });
        }
      }
    }
  }
  return sequences;
}

export function allCaptureMoves(board, color) {
  const all = [];
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const piece = board[r][c];
      if (piece && piece.color === color) {
        findCaptureSequences(board, r, c, piece).forEach((s) => all.push({ from: { r, c }, ...s }));
      }
    }
  return all;
}
export function maxCaptureMoves(board, color) {
  const all = allCaptureMoves(board, color);
  if (all.length === 0) return [];
  const maxLen = Math.max(...all.map((m) => m.captured.length));
  return all.filter((m) => m.captured.length === maxLen);
}
export function simpleMoves(board, color) {
  const moves = [];
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== color) continue;
      if (!piece.king) {
        const fwd = color === "human" ? -1 : 1;
        for (const dc of [-1, 1]) {
          const nr = r + fwd,
            nc = c + dc;
          if (inBounds(nr, nc) && board[nr][nc] === null) moves.push({ from: { r, c }, path: [{ r: nr, c: nc }], captured: [], becameKing: (color === "human" && nr === 0) || (color === "ai" && nr === SIZE - 1) });
        }
      } else {
        for (const [dr, dc] of DIRS) {
          let nr = r + dr,
            nc = c + dc;
          while (inBounds(nr, nc) && board[nr][nc] === null) {
            moves.push({ from: { r, c }, path: [{ r: nr, c: nc }], captured: [], becameKing: false });
            nr += dr;
            nc += dc;
          }
        }
      }
    }
  return moves;
}
export function legalMoves(board, color) {
  const captures = maxCaptureMoves(board, color);
  if (captures.length > 0) return captures;
  return simpleMoves(board, color);
}
export function applyMove(board, move) {
  const b = board.map((row) => [...row]);
  const piece = b[move.from.r][move.from.c];
  b[move.from.r][move.from.c] = null;
  move.captured.forEach((p) => {
    b[p.r][p.c] = null;
  });
  const finalPos = move.path[move.path.length - 1];
  b[finalPos.r][finalPos.c] = { color: piece.color, king: piece.king || move.becameKing };
  return b;
}
export function countPieces(board, color, kingsOnly) {
  let n = 0;
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const p = board[r][c];
      if (p && p.color === color && (!kingsOnly || p.king)) n++;
    }
  return n;
}

// ===== Online reducer =====
// seat 'A' plays the "human" side, seat 'B' plays the "ai" side (naming kept from
// the original local implementation; online neither seat is actually AI-controlled).
export function initDamesState() {
  return { board: initialBoard(), turn: "A" };
}
function seatColor(seat) {
  return seat === "A" ? "human" : "ai";
}

/** message: { type:'move', seat, from:{r,c}, path:[...], captured:[...], becameKing } */
export function damesReducer(state, msg) {
  if (msg.type !== "move") return state;
  if (msg.seat !== state.turn) return state;
  const color = seatColor(msg.seat);
  const legal = legalMoves(state.board, color);
  const matches = legal.find((m) => m.from.r === msg.from.r && m.from.c === msg.from.c && JSON.stringify(m.path) === JSON.stringify(msg.path));
  if (!matches) return state;
  const board = applyMove(state.board, matches);
  return { board, turn: state.turn === "A" ? "B" : "A" };
}
