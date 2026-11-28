// Pseudos of the players in the current online room, keyed by the game's own seat id.
// Updated on every render of the room component, read by the game's label helpers, so each
// game can show real names without threading a prop through every sub-component.
let current = {};

export function setLiveNames(names) {
  current = names || {};
}

export function liveName(seat, fallback) {
  const n = current[seat];
  return n ? n : fallback;
}
