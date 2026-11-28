import React, { useState } from "react";
import { getInvite } from "../multiplayer/invite.js";
import { Layers, Trophy, RefreshCw, Wifi, Sparkles } from "lucide-react";
import GameScreen from "../components/GameScreen.jsx";
import GameHeader from "../components/GameHeader.jsx";
import Confetti from "../components/Confetti.jsx";
import { useToast } from "../components/Toast.jsx";
import { useOnlineRoom } from "../multiplayer/useOnlineRoom.js";
import { RoomCodeCard, ConnectingPulse, PeerStatusChip, ButtonSpinner } from "../multiplayer/OnlineUI.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { RULES } from "../rulesContent.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono, GAME_ACCENTS } from "../theme.js";
import { initGame, canPlay, reducer, cardColor, computeAiMove, legalDiscardPiles, RAFALE_AT } from "./skipboEngine.js";

const COLOR_HEX = { blue: "#1565c0", green: "#2e7d32", red: "#c62828", skipbo: "#1c1c1c" };
const COLOR_HEX_LIGHT = { blue: "#42a5f5", green: "#66bb6a", red: "#ef5350", skipbo: "#616161" };

function Card({ card, size = "normal", onClick, disabled, faceDown, selected, peek }) {
  const w = size === "small" ? 42 : size === "tiny" ? 32 : 56;
  const h = w * 1.42;
  if (faceDown) {
    return (
      <div style={{ width: w, height: h, background: FELT, border: `2px solid ${PAPER}`, borderRadius: 8 }} className="shrink-0 flex items-center justify-center">
        <div style={{ width: "55%", height: "55%", borderRadius: "50%", background: "rgba(250,245,230,0.15)" }} />
      </div>
    );
  }
  if (!card) return <div style={{ width: w, height: h, border: `2px dashed ${PAPER_LINE}`, borderRadius: 8 }} className="shrink-0" />;
  const color = cardColor(card);
  const isWild = card.kind === "skipbo";
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      style={{
        width: w,
        height: h,
        background: isWild
          ? "linear-gradient(160deg, #4a3b6b 0%, #1c1c1c 60%)"
          : `linear-gradient(160deg, ${COLOR_HEX_LIGHT[color]} 0%, ${COLOR_HEX[color]} 55%)`,
        border: `2px solid ${selected ? GOLD : "#faf5e6"}`,
        borderRadius: 8,
        boxShadow: selected ? `0 4px 0 ${GOLD}, 0 6px 10px rgba(0,0,0,0.35)` : "0 2px 0 rgba(0,0,0,0.25), 0 3px 6px rgba(0,0,0,0.25)",
        color: "#faf5e6",
        position: "relative",
        opacity: disabled ? 0.45 : 1,
        transform: selected ? "translateY(-4px)" : "none",
        overflow: "hidden",
      }}
      className="shrink-0 flex items-center justify-center active:scale-95 transition-all"
    >
      {/* A soft glossy highlight in the upper-left, like light catching a real card's coated surface. */}
      <div style={{ position: "absolute", top: -6, left: -6, width: "70%", height: "55%", background: "radial-gradient(ellipse at top left, rgba(255,255,255,0.35), transparent 70%)", pointerEvents: "none" }} />
      {isWild ? (
        <div className="flex flex-col items-center justify-center gap-0.5" style={{ position: "relative" }}>
          <div style={{ position: "absolute", inset: -6, background: "conic-gradient(from 0deg, #e53935, #fdd835, #43a047, #1e88e5, #e53935)", opacity: 0.28, borderRadius: "50%", filter: "blur(3px)" }} />
          <Sparkles size={size === "small" || size === "tiny" ? 14 : 20} color="#ffd54f" style={{ position: "relative" }} />
          {size === "normal" && (
            <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 8, fontWeight: 700, letterSpacing: 0.5, position: "relative" }}>SKIP-BO</span>
          )}
        </div>
      ) : (
        <>
          <span
            style={{
              position: "absolute",
              top: 3,
              left: 4,
              fontFamily: "'Space Mono', monospace",
              fontWeight: 700,
              fontSize: peek ? 12 : size === "small" || size === "tiny" ? 8 : 10,
              opacity: 0.95,
            }}
          >
            {card.value}
          </span>
          <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: size === "tiny" ? 15 : size === "small" ? 18 : 26 }}>{card.value}</span>
          <span
            style={{
              position: "absolute",
              bottom: 3,
              right: 4,
              fontFamily: "'Space Mono', monospace",
              fontWeight: 700,
              fontSize: size === "small" || size === "tiny" ? 8 : 10,
              opacity: 0.85,
              transform: "rotate(180deg)",
            }}
          >
            {card.value}
          </span>
        </>
      )}
    </Tag>
  );
}

const SKB_CSS = `
@keyframes skbLanding { 0% { box-shadow: 0 0 0 4px rgba(255,215,64,1), 0 0 26px 10px rgba(255,215,64,.8);} 100% { box-shadow: 0 0 0 0 rgba(255,215,64,0), 0 0 0 0 rgba(255,215,64,0);} }
@keyframes skbPop { 0% { transform: translateY(-26px) scale(1.25); opacity:.2;} 60% { transform: translateY(3px) scale(.96); opacity:1;} 100% { transform: none;} }
@keyframes skbBanner { 0% { transform: translate(-50%,-50%) scale(.5); opacity:0;} 12% { transform: translate(-50%,-50%) scale(1.12); opacity:1;} 22% { transform: translate(-50%,-50%) scale(1);} 85% { transform: translate(-50%,-50%) scale(1); opacity:1;} 100% { transform: translate(-50%,-62%) scale(.95); opacity:0;} }
@keyframes skbShake { 0%,100% { transform: translateX(0);} 15% { transform: translateX(-7px) rotate(-3deg);} 35% { transform: translateX(7px) rotate(3deg);} 55% { transform: translateX(-5px);} 75% { transform: translateX(5px);} }
@keyframes skbBurst { 0% { transform: translate(0,0) scale(.3); opacity:1;} 100% { transform: translate(var(--dx), var(--dy)) scale(1.3) rotate(var(--rot)); opacity:0;} }
@keyframes skbVignette { 0% { opacity:.65;} 100% { opacity:0;} }
@keyframes skbTurn { 0%,100% { box-shadow: 0 0 0 2px rgba(46,125,50,.9), 0 0 14px 2px rgba(46,125,50,.3);} 50% { box-shadow: 0 0 0 2px rgba(102,187,106,1), 0 0 24px 8px rgba(102,187,106,.5);} }
`;

function bannerText(ev, me, labels) {
  const by = ev.by === me ? "Tu" : labels[ev.by];
  const parts = [];
  if (ev.type === "complete" || ev.type === "rafale") {
    if (ev.type === "complete") parts.push("✨ Pile complète !");
  }
  if (ev.rafale) parts.push(ev.rafaleVictims?.includes(me) ? "⚡ RAFALE ! Tu piocheras 1 carte de moins" : ev.by === me ? "⚡ Rafale !" : `⚡ Rafale de ${by}`);
  return parts.join("  ·  ");
}

/** A pile of stacked cards: the top one in full, and up to 3 older ones peeking out behind it so you can see the stack's depth. */
function BuildStack({ pile, landed }) {
  const behind = pile.slice(Math.max(0, pile.length - 4), pile.length - 1);
  const off = 3;
  const pad = behind.length * off;
  return (
    <div style={{ position: "relative", width: 56 + pad, height: 79.5 + pad, isolation: "isolate" }}>
      {behind.map((c, j) => {
        const k = behind.length - j; // distance below the top
        return (
          <div
            key={c.id}
            style={{
              position: "absolute", left: k * off, top: k * off, width: 56, height: 79.5, borderRadius: 8,
              background: `linear-gradient(160deg, ${COLOR_HEX_LIGHT[cardColor(c)]}, ${COLOR_HEX[cardColor(c)]})`,
              border: "2px solid #faf5e6", boxShadow: "0 2px 4px rgba(0,0,0,.35)", filter: `brightness(${1 - k * 0.1})`, zIndex: j,
            }}
          />
        );
      })}
      <div key={pile.length} style={{ position: "absolute", left: 0, top: 0, zIndex: 10, animation: landed ? "skbPop .4s ease-out" : undefined }}>
        <Card card={pile[pile.length - 1]} />
      </div>
    </div>
  );
}

/** Discard pile shown as a vertical fan: the last cards overlap but each keeps its number visible. */
function DiscardFan({ pile, selected }) {
  const shown = pile.slice(-4);
  const step = 15;
  const h = 59.6 + Math.max(0, shown.length - 1) * step;
  if (shown.length === 0) return <Card card={null} size="small" />;
  return (
    <div style={{ position: "relative", width: 42, height: h }}>
      {shown.map((c, i) => (
        <div key={c.id} style={{ position: "absolute", top: i * step, left: 0, zIndex: i }}>
          <Card card={c} size="small" peek selected={selected && i === shown.length - 1} />
        </div>
      ))}
    </div>
  );
}

function Burst() {
  const parts = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const r = 70 + (i % 3) * 30;
    return { dx: Math.cos(a) * r, dy: Math.sin(a) * r, rot: (i % 2 ? 1 : -1) * 120, e: ["✨", "⭐", "💥"][i % 3] };
  });
  return (
    <>
      {parts.map((p, i) => (
        <span key={i} style={{ position: "absolute", left: "50%", top: "50%", fontSize: 18, pointerEvents: "none", "--dx": `${p.dx}px`, "--dy": `${p.dy}px`, "--rot": `${p.rot}deg`, animation: "skbBurst .9s ease-out forwards", zIndex: 35 }}>{p.e}</span>
      ))}
    </>
  );
}

function Play({ seats, mySeat, state, dispatch, isOnline, waitingMessage, seatLabels }) {
  const [selected, setSelected] = useState(null);
  const [discardHandId, setDiscardHandId] = useState(null);
  const [viewingPile, setViewingPile] = useState(null); // discard pile index being inspected, or null
  const [drag, setDrag] = useState(null); // { source, card, x, y } | null
  const [hoverPile, setHoverPile] = useState(null);
  const [justLanded, setJustLanded] = useState(null);
  const buildingRefs = React.useRef([]);
  const { showToast, ToastNode } = useToast();

  const prevBuildingRef = React.useRef(state.building.map((p) => p.length));
  React.useEffect(() => {
    const prev = prevBuildingRef.current;
    const grownIdx = state.building.findIndex((p, i) => p.length > (prev[i] ?? 0) && p.length > 0);
    prevBuildingRef.current = state.building.map((p) => p.length);
    if (grownIdx !== -1) {
      setJustLanded(grownIdx);
      const t = setTimeout(() => setJustLanded((cur) => (cur === grownIdx ? null : cur)), 750);
      return () => clearTimeout(t);
    }
  }, [state.building]);

  // Table-wide events (pile completed / sabotage), shown as a banner + particle burst.
  const [eventBanner, setEventBanner] = useState(null);
  const seenEventRef = React.useRef(state.lastEvent?.id ?? 0);
  React.useEffect(() => {
    const ev = state.lastEvent;
    if (!ev || ev.id === seenEventRef.current) return;
    seenEventRef.current = ev.id;
    setEventBanner(ev);
    if (ev.rafaleVictims?.includes(mySeat)) {
      try { navigator.vibrate?.([90, 50, 90]); } catch { /* unsupported */ }
    }
    const t = setTimeout(() => setEventBanner((cur) => (cur && cur.id === ev.id ? null : cur)), 2300);
    return () => clearTimeout(t);
  }, [state.lastEvent]); // eslint-disable-line react-hooks/exhaustive-deps

  const brutal = !!state.rules?.brutal;
  const iAmVictim = !!eventBanner && !!eventBanner.rafaleVictims?.includes(mySeat);

  const oppSeats = seats.filter((s) => s !== mySeat);
  const myTurn = state.turn === mySeat;
  const gameOver = !!state.winner;
  const iWon = state.winner === mySeat;

  function selectSource(source, card) {
    if (!myTurn || gameOver) return;
    setDiscardHandId(null);
    setSelected((cur) => (cur && cur.card.id === card.id ? null : { source, card }));
  }

  function tryPlay(buildingIdx, source, card) {
    const src = source ?? selected?.source;
    const c = card ?? selected?.card;
    if (!src || !myTurn) return;
    if (!canPlay(c, state.building[buildingIdx])) {
      showToast("Cette carte ne peut pas aller là");
      return;
    }
    dispatch({ type: "play", seat: mySeat, source: src, buildingIdx });
    setSelected(null);
  }

  function discardTo(pileIdx) {
    if (discardHandId === null || !myTurn) return;
    const dc = state.hand[mySeat].find((c) => c.id === discardHandId);
    if (dc && !legalDiscardPiles(state, mySeat, dc).includes(pileIdx)) {
      showToast("Acharné : pose sur une carte plus grande ou égale (ou une pile vide)");
      return;
    }
    dispatch({ type: "discard", seat: mySeat, cardId: discardHandId, pileIdx });
    setDiscardHandId(null);
    showToast("Tour terminé");
  }

  function pileIndexAt(x, y) {
    for (let i = 0; i < buildingRefs.current.length; i++) {
      const el = buildingRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return i;
    }
    return null;
  }

  const dragRef = React.useRef(null);

  function startDrag(e, source, card) {
    if (!myTurn || gameOver) return;
    e.preventDefault();
    setDiscardHandId(null);
    const point = e.touches ? e.touches[0] : e;
    const rect = e.currentTarget.getBoundingClientRect();
    // Where within the card the finger/cursor actually landed — kept constant
    // for the whole drag so the card stays anchored to that exact spot
    // instead of snapping to be centered under the pointer the moment the
    // drag starts (which felt like a jump/offset when grabbing off-center).
    const grabOffsetX = point.clientX - rect.left;
    const grabOffsetY = point.clientY - rect.top;
    const next = { source, card, x: point.clientX, y: point.clientY, startX: point.clientX, startY: point.clientY, moved: false, grabOffsetX, grabOffsetY, cardW: rect.width, cardH: rect.height };
    dragRef.current = next;
    setDrag(next);
  }

  function onDragMove(e) {
    if (!dragRef.current) return;
    const point = e.touches ? e.touches[0] : e;
    const x = point.clientX,
      y = point.clientY;
    const d = dragRef.current;
    const moved = d.moved || Math.hypot(x - d.startX, y - d.startY) > 16;
    const next = { ...d, x, y, moved };
    dragRef.current = next;
    setDrag(next);
    setHoverPile(moved ? pileIndexAt(x, y) : null);
  }

  function onDragEnd() {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    if (!d.moved) {
      // a tap, not a real drag — fall back to the familiar tap-to-select flow
      selectSource(d.source, d.card);
      setDrag(null);
      setHoverPile(null);
      return;
    }
    const target = pileIndexAt(d.x, d.y);
    if (target !== null) tryPlay(target, d.source, d.card);
    setDrag(null);
    setHoverPile(null);
  }

  const isDragging = !!drag;
  React.useEffect(() => {
    if (!isDragging) return;
    const move = (e) => onDragMove(e);
    const up = () => onDragEnd();
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    window.addEventListener("touchmove", move, { passive: false });
    window.addEventListener("touchend", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDragging]);

  const myStock = state.stock[mySeat];
  const myHand = state.hand[mySeat];

  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-2xl rounded-2xl card-shadow p-3 flex flex-col gap-3 relative">
      <style>{SKB_CSS}</style>
      {ToastNode}
      {iAmVictim && <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: "radial-gradient(ellipse at center, transparent 40%, rgba(198,40,40,.85) 100%)", animation: "skbVignette 1.2s ease-out forwards", pointerEvents: "none", zIndex: 45 }} />}

      {isOnline && waitingMessage && !gameOver && (
        <div style={{ background: PAPER_ALT }} className="rounded-lg p-2 text-center">
          <span style={fontBody} className="text-xs">{waitingMessage}</span>
        </div>
      )}

      {gameOver && (
        <div style={{ background: FELT, color: PAPER, position: "relative", overflow: "hidden" }} className="rounded-xl p-3 flex items-center gap-2 justify-center">
          {iWon && <Confetti count={24} />}
          <Trophy size={18} color={GOLD} />
          <span style={fontBody} className="text-sm font-semibold">{iWon ? "Tu as vidé ta pile — tu gagnes !" : `${seatLabels[state.winner] || "Un adversaire"} a vidé sa pile en premier`}</span>
        </div>
      )}

      {!gameOver && (
        <div style={{ background: myTurn ? GREEN_OK : PAPER_ALT, color: myTurn ? PAPER : "#8d7a52" }} className="rounded-lg py-1.5 text-center">
          <span style={fontBody} className="text-xs font-semibold">
            {myTurn ? (selected ? `Carte sélectionnée : touche une pile de construction en surbrillance` : discardHandId !== null ? "Touche une carte puis une de tes piles de défausse" : "À toi de jouer — touche une carte") : `Tour de ${seatLabels[state.turn] || "l'adversaire"}…`}
          </span>
        </div>
      )}

      {brutal && !gameOver && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span style={{ background: RED, color: PAPER, ...fontMono, fontSize: 10 }} className="rounded-full px-2 py-0.5">🔥 Acharné</span>
          <span style={{ background: PAPER_ALT, ...fontMono, fontSize: 10 }} className="rounded-full px-2 py-0.5">Défausses décroissantes</span>
          {(state.turnPlays || 0) > 0 && (
            <span style={{ background: GOLD, color: INK, ...fontMono, fontSize: 10, fontWeight: 700 }} className="rounded-full px-2 py-0.5">
              Série ×{state.turnPlays}{state.turnPlays < RAFALE_AT ? ` · rafale à ${RAFALE_AT}` : " 🔥"}
            </span>
          )}
        </div>
      )}

      {/* Opponent panel */}
      <div className="w-full overflow-x-auto py-2 px-1">
        <div className="flex gap-2" style={{ minWidth: "min-content" }}>
          {oppSeats.map((oSeat) => {
            const oStock = state.stock[oSeat];
            const oHandCount = state.hand[oSeat]?.length ?? 0;
            const isTheirTurn = state.turn === oSeat && !gameOver;
            return (
              <div key={oSeat} style={{ background: isTheirTurn ? "rgba(46,125,50,0.15)" : PAPER_ALT, borderRadius: 12, border: isTheirTurn ? `1.5px solid ${GREEN_OK}` : "1.5px solid transparent", animation: isTheirTurn ? "skbTurn 1.4s ease-in-out infinite" : undefined }} className="p-2 flex items-center gap-2 shrink-0">
                <span style={{ ...fontBody, fontSize: 9, color: "#8d7a52", writingMode: "vertical-rl" }}>{seatLabels[oSeat]}</span>
                <div className="relative">
                  <Card card={oStock[oStock.length - 1]} size="small" disabled />
                  <span style={{ position: "absolute", bottom: -6, right: -6, background: FELT, color: PAPER, fontFamily: "'Space Mono', monospace", fontSize: 10, borderRadius: 10, padding: "1px 5px" }}>{oStock.length}</span>
                </div>
                <div className="flex gap-0.5">
                  {[0, 1, 2, 3].map((i) => (
                    <Card key={i} card={state.discard[oSeat][i][state.discard[oSeat][i].length - 1]} size="tiny" disabled />
                  ))}
                </div>
                <div className="flex flex-col items-center gap-1">
                  <span style={{ ...fontBody, fontSize: 8, color: "#8d7a52" }}>{oHandCount}</span>
                  <div className="flex gap-0.5">
                    {Array.from({ length: Math.min(oHandCount, 3) }).map((_, i) => (
                      <div key={i} style={{ width: 10, height: 15, background: FELT, borderRadius: 2, border: `1px solid ${PAPER}` }} />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Building piles */}
      <div
        style={{
          background: "radial-gradient(ellipse at center, #0e6b46 0%, #0b5d3b 60%, #073d27 100%)",
          backgroundImage: "radial-gradient(ellipse at center, #0e6b46 0%, #0b5d3b 60%, #073d27 100%), repeating-linear-gradient(45deg, rgba(255,255,255,0.02) 0, rgba(255,255,255,0.02) 2px, transparent 2px, transparent 10px)",
          border: "3px solid #5c4d33",
          boxShadow: "inset 0 2px 8px rgba(0,0,0,0.35)",
        }}
        className="rounded-xl p-3 pb-4 flex flex-col items-center gap-2 relative"
      >
        {eventBanner && (
          <>
            <Burst key={`b${eventBanner.id}`} />
            <div
              key={`e${eventBanner.id}`}
              style={{
                position: "absolute", left: "50%", top: "24%", zIndex: 40, pointerEvents: "none", textAlign: "center", width: "max-content", maxWidth: "88%",
                background: eventBanner.type === "complete" && !eventBanner.rafale ? "linear-gradient(90deg,#f9a825,#ffd54f)" : "linear-gradient(90deg,#b71c1c,#e53935)",
                color: eventBanner.type === "complete" && !eventBanner.rafale ? INK : "#fff", borderRadius: 14, padding: "10px 16px", boxShadow: "0 8px 24px rgba(0,0,0,.45)",
                animation: "skbBanner 2.3s ease-out forwards", ...fontDisplay, fontSize: 17,
              }}
            >
              {bannerText(eventBanner, mySeat, seatLabels)}
            </div>
          </>
        )}
        <span style={{ ...fontBody, color: PAPER_LINE }} className="text-xs">Piles communes · Pioche : {state.drawPile.length}</span>
        <div className="flex items-center justify-center gap-2.5">
          {state.building.map((pile, i) => {
            const needed = pile.length + 1;
            const activeCard = drag?.card ?? selected?.card;
            const isValidTarget = activeCard && canPlay(activeCard, pile);
            const isInvalidTarget = activeCard && !canPlay(activeCard, pile);
            const isHovered = drag && hoverPile === i;
            const landed = justLanded === i;
            return (
              <button
                key={i}
                ref={(el) => (buildingRefs.current[i] = el)}
                onClick={() => selected && tryPlay(i)}
                disabled={!selected && !drag}
                style={{
                  borderRadius: 10,
                  padding: 3,
                  background: isHovered && isValidTarget ? "rgba(46,125,50,0.55)" : isValidTarget ? "rgba(46,125,50,0.35)" : "transparent",
                  boxShadow: isHovered && isValidTarget ? `0 0 0 3px ${GREEN_OK}` : isValidTarget ? `0 0 0 2px ${GREEN_OK}` : isHovered && isInvalidTarget ? `0 0 0 2px ${RED}` : "none",
                  opacity: isInvalidTarget && !isHovered ? 0.4 : 1,
                  transform: isHovered && isValidTarget ? "scale(1.08)" : "scale(1)",
                  transition: "all 0.15s ease",
                  animation: landed ? "skbLanding 0.7s ease-out" : "none",
                }}
                className="flex flex-col items-center gap-1"
              >
                {pile.length === 0 ? <Card card={null} /> : <BuildStack pile={pile} landed={landed} />}
                <span style={{ fontFamily: "'Space Mono', monospace", color: pile.length === 0 ? GOLD : PAPER, fontSize: 10, fontWeight: 700 }}>
                  {pile.length === 0 ? "1 ou 🃏" : needed > 12 ? "12/12" : `attend ${needed}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* My discard piles */}
      <div className="flex flex-col items-center gap-1">
        <span style={{ ...fontBody, fontSize: 10, color: "#8d7a52" }}>Tes piles de défausse</span>
        <div className="flex gap-2.5 justify-center">
          {[0, 1, 2, 3].map((i) => {
            const pile = state.discard[mySeat][i];
            const top = pile[pile.length - 1];
            const isTargetForDiscard = discardHandId !== null;
            const discardCard = isTargetForDiscard ? myHand.find((c) => c.id === discardHandId) : null;
            const discardLegal = !discardCard || legalDiscardPiles(state, mySeat, discardCard).includes(i);
            const isSelectedSource = selected?.source?.discard === i;
            const isDraggedSource = drag?.source?.discard === i;
            return (
              <div key={i} className="flex flex-col items-center gap-1">
                <button
                  onClick={isTargetForDiscard ? () => discardTo(i) : undefined}
                  onMouseDown={!isTargetForDiscard && top ? (e) => startDrag(e, { discard: i }, top) : undefined}
                  onTouchStart={!isTargetForDiscard && top ? (e) => startDrag(e, { discard: i }, top) : undefined}
                  style={{ borderRadius: 10, padding: 2, boxShadow: isTargetForDiscard && discardLegal ? `0 0 0 2px ${GOLD}, 0 0 12px ${GOLD}` : "none", opacity: isDraggedSource ? 0.3 : isTargetForDiscard && !discardLegal ? 0.35 : 1, touchAction: isTargetForDiscard ? "auto" : "none" }}
                >
                  <DiscardFan pile={pile} selected={isSelectedSource} />
                </button>
                {pile.length > 0 && (
                  <button onClick={() => setViewingPile(i)} style={{ ...fontBody, color: "#8d7a52" }} className="text-xs underline">
                    voir ({pile.length})
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {viewingPile !== null && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 50 }} className="flex items-center justify-center p-4" onClick={() => setViewingPile(null)}>
          <div style={{ background: PAPER, borderRadius: 16, maxHeight: "80vh", maxWidth: 420 }} className="w-full p-4 flex flex-col gap-3 overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <span style={{ ...fontBody, color: INK, fontWeight: 600 }} className="text-sm text-center">
              Ta pile de défausse {viewingPile + 1} — {state.discard[mySeat][viewingPile].length} carte(s), la plus récente en haut
            </span>
            <div className="flex flex-col-reverse gap-1 items-center overflow-y-auto" style={{ maxHeight: "60vh" }}>
              {state.discard[mySeat][viewingPile].map((c, idx) => (
                <div key={c.id} className="flex items-center gap-2">
                  <Card card={c} size="small" />
                  {idx === state.discard[mySeat][viewingPile].length - 1 && <span style={{ ...fontBody, color: GOLD }} className="text-xs">← jouable</span>}
                </div>
              ))}
            </div>
            <button onClick={() => setViewingPile(null)} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="rounded-xl py-2 text-sm font-semibold">
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* My stock pile */}
      <div className="flex items-center justify-center gap-2">
        <div className="flex flex-col items-center gap-1">
          <span style={{ ...fontBody, fontSize: 10, color: "#8d7a52" }}>Ta pile (à vider !)</span>
          <div
            className="relative"
            onMouseDown={(e) => myStock.length > 0 && startDrag(e, "stock", myStock[myStock.length - 1])}
            onTouchStart={(e) => myStock.length > 0 && startDrag(e, "stock", myStock[myStock.length - 1])}
            style={{ touchAction: "none", animation: iAmVictim ? "skbShake .6s ease-in-out" : undefined }}
          >
            {myStock.length > 2 && <div style={{ position: "absolute", top: 4, left: 4, width: 52, height: 74, background: "#7a6a4a", borderRadius: 8, border: "2px solid #faf5e6", zIndex: -2 }} />}
            {myStock.length > 1 && <div style={{ position: "absolute", top: 2, left: 2, width: 52, height: 74, background: "#8d7a52", borderRadius: 8, border: "2px solid #faf5e6", zIndex: -1 }} />}
            <Card
              card={myStock[myStock.length - 1]}
              disabled={!myTurn || myStock.length === 0}
              selected={selected?.source === "stock"}
            />
            <span style={{ position: "absolute", bottom: -6, right: -6, background: RED, color: PAPER, fontFamily: "'Space Mono', monospace", fontSize: 11, fontWeight: 700, borderRadius: 10, padding: "1px 6px" }}>{myStock.length}</span>
          </div>
        </div>
      </div>

      {/* My hand */}
      <div className="flex flex-col items-center gap-1">
        <span style={{ ...fontBody, fontSize: 10, color: "#8d7a52" }}>Ta main</span>
        <div className="flex gap-1.5 flex-wrap justify-center">
          {myHand.map((c) => {
            const inDiscardMode = discardHandId !== null;
            return (
              <div
                key={c.id}
                onMouseDown={!inDiscardMode ? (e) => startDrag(e, { hand: c.id }, c) : undefined}
                onTouchStart={!inDiscardMode ? (e) => startDrag(e, { hand: c.id }, c) : undefined}
                style={{ opacity: drag?.card.id === c.id ? 0.3 : 1, touchAction: inDiscardMode ? "auto" : "none" }}
              >
                <Card
                  card={c}
                  selected={selected?.card.id === c.id || discardHandId === c.id}
                  onClick={inDiscardMode ? () => setDiscardHandId(c.id) : undefined}
                  disabled={!myTurn}
                />
              </div>
            );
          })}
        </div>
      </div>

      {drag && (
        <div style={{ position: "fixed", left: drag.x - drag.grabOffsetX, top: drag.y - drag.grabOffsetY, pointerEvents: "none", zIndex: 60, transform: "rotate(-4deg) scale(1.1)" }}>
          <Card card={drag.card} selected />
        </div>
      )}

      {myTurn && !gameOver && (
        <div className="flex flex-col items-center gap-2">
          {discardHandId === null ? (
            <button
              onClick={() => {
                setSelected(null);
                if (myHand.length > 0) setDiscardHandId(myHand[0].id);
              }}
              style={{ background: PAPER_LINE, color: INK, ...fontBody }}
              className="rounded-xl px-4 py-2 text-sm font-semibold active:scale-95 transition"
            >
              Terminer le tour (défausser)
            </button>
          ) : (
            <button onClick={() => setDiscardHandId(null)} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
              Annuler
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ModePicker({ onPick }) {
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu jouer ?</p>
      <button onClick={() => onPick("ai")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🤖 Contre l'IA (choisis le nombre d'adversaires)
      </button>
      <button onClick={() => onPick("online")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        🌐 En ligne, 2 à 5 joueurs (code de salon)
      </button>
    </div>
  );
}

const ALL_SEATS = ["A", "B", "C", "D", "E"];
const SEAT_NAMES = { A: "Toi", B: "Joueur 2", C: "Joueur 3", D: "Joueur 4", E: "Joueur 5" };
function onlineLabels(room, mySeat) {
  const names = room.seatNames(ALL_SEATS);
  const out = {};
  ALL_SEATS.forEach((s, i) => {
    out[s] = s === mySeat ? "Toi" : names[s] || `Joueur ${i + 1}`;
  });
  return out;
}
const AI_NAMES = { B: "IA 1", C: "IA 2", D: "IA 3", E: "IA 4" };

function StockSizePicker({ value, onChange }) {
  const presets = [15, 20, 25, 30];
  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">Nombre de cartes dans la pile de réserve</span>
      <div className="flex gap-2 flex-wrap justify-center">
        {presets.map((p) => (
          <button
            key={p}
            onClick={() => onChange(p)}
            style={{ background: value === p ? FELT : PAPER_LINE, color: value === p ? PAPER : INK, fontFamily: "'Space Mono', monospace" }}
            className="rounded-lg px-3 py-1.5 text-sm font-bold"
          >
            {p}
          </button>
        ))}
        <input
          type="number"
          inputMode="numeric"
          min={5}
          max={50}
          value={value}
          onChange={(e) => onChange(Math.max(5, Math.min(50, Number(e.target.value) || 5)))}
          style={{ fontFamily: "'Space Mono', monospace", fontSize: 16, borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent" }}
          className="w-16 text-center outline-none"
        />
      </div>
      <span style={{ ...fontBody, color: "#8d7a52" }} className="text-xs">Règle officielle : 30 à 2-4 joueurs, 20 à 5-6 joueurs.</span>
    </div>
  );
}

function AiSetup({ onStart }) {
  const [opponentCount, setOpponentCount] = useState(1);
  const [stockSize, setStockSize] = useState(30);
  const [brutal, setBrutal] = useState(false);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-4">
      <Layers size={26} color={FELT} />
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Contre l'IA</p>
      <div className="flex flex-col items-center gap-2 w-full">
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">Contre combien d'IA ?</span>
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((n) => (
            <button key={n} onClick={() => setOpponentCount(n)} style={{ background: opponentCount === n ? FELT : PAPER_LINE, color: opponentCount === n ? PAPER : INK, fontFamily: "'Space Mono', monospace" }} className="w-11 h-11 rounded-lg font-bold">
              {n}
            </button>
          ))}
        </div>
      </div>
      <StockSizePicker value={stockSize} onChange={setStockSize} />
      <button onClick={() => setBrutal((v) => !v)} style={{ background: brutal ? RED : PAPER_LINE, color: brutal ? PAPER : INK }} className="w-full rounded-xl px-3 py-2.5 flex flex-col gap-0.5 text-left active:scale-95 transition">
        <span className="flex items-center justify-between">
          <span style={fontBody} className="text-xs font-semibold">🔥 Mode ultra acharné</span>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11 }}>{brutal ? "Activé" : "Désactivé"}</span>
        </span>
        <span style={{ ...fontBody, fontSize: 10, opacity: 0.8 }}>Seulement 8 jokers · défausses décroissantes · rafale : 5 cartes posées en un tour = les adversaires piochent 1 carte de moins</span>
      </button>
      <button onClick={() => onStart(opponentCount, stockSize, brutal)} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        Commencer la partie
      </button>
    </div>
  );
}

function AiGame({ opponentCount, stockSize, brutal, onLeave }) {
  const seats = ALL_SEATS.slice(0, opponentCount + 1);
  const aiSeats = seats.slice(1);
  const [state, setState] = usePersistentState("skipbo:aiState", () => initGame(seats, stockSize, { brutal }));
  const [thinking, setThinking] = useState(false);

  function dispatch(msg) {
    setState((s) => reducer(s, msg));
  }

  function restart() {
    setState(initGame(seats, stockSize, { brutal }));
  }

  // A game saved before the rules/turn counter existed: start fresh.
  React.useEffect(() => {
    if (state.rules === undefined || state.turnNo === undefined || state.turnPlays === undefined || (state.rules.brutal && state.rules.v !== 3)) restart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (state.winner || !aiSeats.includes(state.turn)) {
      setThinking(false);
      return;
    }
    setThinking(true);
    const t = setTimeout(() => {
      const move = computeAiMove(state, state.turn);
      if (move) dispatch(move);
      setThinking(false);
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <Play seats={seats} mySeat="A" state={state} dispatch={dispatch} isOnline={false} seatLabels={{ ...SEAT_NAMES, ...AI_NAMES }} />
      {thinking && !state.winner && <span style={{ ...fontBody, color: PAPER_LINE }} className="text-xs">L'IA joue…</span>}
      <div className="flex gap-3">
        <button onClick={restart} style={{ background: "transparent", color: PAPER_LINE, ...fontBody }} className="text-xs flex items-center gap-1">
          <RefreshCw size={12} /> Recommencer
        </button>
        <button onClick={onLeave} style={{ background: "transparent", color: PAPER_LINE, ...fontBody }} className="text-xs underline">
          Changer de mode
        </button>
      </div>
    </div>
  );
}

function OnlineConfigure({ onCreate, onGoJoin, onBack }) {
  const [stockSize, setStockSize] = useState(20);
  const [brutal, setBrutal] = useState(false);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <Wifi size={26} color={FELT} />
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Créer un salon</p>
      <StockSizePicker value={stockSize} onChange={setStockSize} />
      <button onClick={() => setBrutal((v) => !v)} style={{ background: brutal ? RED : PAPER_LINE, color: brutal ? PAPER : INK }} className="w-full rounded-xl px-3 py-2.5 flex flex-col gap-0.5 text-left active:scale-95 transition">
        <span className="flex items-center justify-between">
          <span style={fontBody} className="text-xs font-semibold">🔥 Mode ultra acharné</span>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11 }}>{brutal ? "Activé" : "Désactivé"}</span>
        </span>
        <span style={{ ...fontBody, fontSize: 10, opacity: 0.8 }}>Seulement 8 jokers · défausses décroissantes · rafale : 5 cartes posées en un tour = les adversaires piochent 1 carte de moins</span>
      </button>
      <button onClick={() => onCreate(stockSize, brutal)} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
        Créer le salon
      </button>
      <button onClick={onGoJoin} style={{ background: "transparent", color: "#6b6250", ...fontBody }} className="text-xs underline">
        J'ai déjà un code, rejoindre
      </button>
      <button onClick={onBack} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
        Retour
      </button>
    </div>
  );
}

function OnlineJoinForm({ onJoin, onBack, busy, errorMsg }) {
  const [code, setCode] = useState(() => getInvite()?.code || "");
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <p style={{ ...fontDisplay, fontSize: 22, textAlign: "center" }}>Rejoindre un salon</p>
      <input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
        placeholder="Code à 4 caractères"
        style={{ fontFamily: "'Space Mono', monospace", borderBottom: `2px solid ${PAPER_LINE}`, background: "transparent", fontSize: 22, letterSpacing: 4, textTransform: "uppercase" }}
        className="w-full py-1.5 outline-none text-center"
      />
      <button onClick={() => onJoin(code)} disabled={busy || code.length !== 4} style={{ background: RED, color: PAPER, ...fontBody, opacity: busy || code.length !== 4 ? 0.6 : 1 }} className="w-full rounded-xl py-3 font-semibold">
        {busy ? "Connexion…" : "Rejoindre"}
      </button>
      <button onClick={onBack} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
        Retour
      </button>
      {errorMsg && <span style={{ color: RED, ...fontBody }} className="text-xs text-center">{errorMsg}</span>}
    </div>
  );
}

function OnlineGame({ onLeave }) {
  const room = useOnlineRoom({
    initialState: null,
    reducer: (state, msg) => {
      if (msg.type === "__init__") return msg.game;
      if (!state) return state;
      return reducer(state, msg);
    },
    maxGuests: 4,
  });
  const [screen, setScreen] = useState(() => (getInvite() ? "join" : "choose")); // choose | configure | join | waiting-host | waiting-guest | playing
  const [amHost, setAmHost] = usePersistentState("skipbo:amHost", null);
  const [pendingStockSize, setPendingStockSize] = useState(20);
  const [pendingBrutal, setPendingBrutal] = useState(false);

  React.useEffect(() => {
    if (screen === "waiting-guest" && room.roomData) setScreen("playing");
  }, [screen, room.roomData]);

  async function handleCreate(stockSize, brutal) {
    const code = await room.create();
    if (code) {
      setAmHost(true);
      setPendingStockSize(stockSize);
      setPendingBrutal(!!brutal);
      setScreen("waiting-host");
    }
  }

  async function handleJoin(code) {
    const ok = await room.join(code);
    if (ok) {
      setAmHost(false);
      setScreen("waiting-guest");
    }
  }

  function startGame(stockSize) {
    const guestSeats = ALL_SEATS.slice(1, 1 + room.guestCount);
    const seats = ["A", ...guestSeats];
    const game = initGame(seats, stockSize, { brutal: pendingBrutal });
    room.send({ type: "__init__", game });
    setScreen("playing");
  }

  function cancelToChoose() {
    room.leave();
    setAmHost(null);
    setScreen("choose");
  }

  if (screen === "choose") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
        <Wifi size={26} color={FELT} />
        <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Jouer en ligne</p>
        <button onClick={() => setScreen("configure")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
          Créer un salon
        </button>
        <button onClick={() => setScreen("join")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold">
          Rejoindre avec un code
        </button>
        <p style={{ ...fontBody, color: "#6b6250" }} className="text-xs text-center">2 à 5 joueurs, chacun sur son propre appareil. Connexion directe, aucun compte à créer.</p>
      </div>
    );
  }

  if (screen === "configure") {
    return <OnlineConfigure onCreate={handleCreate} onGoJoin={() => setScreen("join")} onBack={() => setScreen("choose")} />;
  }

  if (screen === "join") {
    return <OnlineJoinForm onJoin={handleJoin} onBack={() => setScreen("choose")} busy={room.status === "joining"} errorMsg={room.error} />;
  }

  if (screen === "waiting-host") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-4">
        <RoomCodeCard code={room.code} />
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-sm text-center">{room.guestCount} joueur(s) rejoint(s) (max 4)</span>
        <button
          onClick={() => startGame(pendingStockSize)}
          disabled={room.guestCount < 1}
          style={{ background: RED, color: PAPER, ...fontBody, opacity: room.guestCount < 1 ? 0.5 : 1 }}
          className="w-full rounded-xl py-3 font-semibold"
        >
          {room.guestCount < 1 ? "En attente d'au moins 1 joueur…" : `Commencer avec ${room.guestCount + 1} joueurs`}
        </button>
        <button onClick={cancelToChoose} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
          Retour
        </button>
      </div>
    );
  }

  if (screen === "waiting-guest") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-4">
        <ConnectingPulse label="Connecté ! En attente que l'hôte lance la partie…" />
        <button onClick={cancelToChoose} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
          Retour
        </button>
      </div>
    );
  }

  // playing
  const seatForMe = amHost ? "A" : ALL_SEATS[1 + (room.guestIndex ?? 0)];
  const guestsExpected = room.roomData ? room.roomData.seats.length - 1 : 0;
  const waitingMessage = amHost && room.guestCount < guestsExpected ? `${room.guestCount}/${guestsExpected} autres joueurs connectés` : null;

  if (!room.roomData) {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 text-center">
        <span style={fontBody} className="text-sm">Chargement de la partie…</span>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <PeerStatusChip connected code={room.code} players={room.playerNames} myIndex={room.myIndex} />
      <Play seats={room.roomData.seats} mySeat={seatForMe} state={room.roomData} dispatch={room.send} isOnline waitingMessage={waitingMessage} seatLabels={onlineLabels(room, seatForMe)} />
      <button
        onClick={() => {
          room.leave();
          setAmHost(null);
          onLeave();
        }}
        style={{ background: "transparent", color: PAPER_LINE, ...fontBody }}
        className="text-xs underline"
      >
        Quitter le salon
      </button>
    </div>
  );
}

export default function SkipBo({ onBack }) {
  const [mode, setMode] = usePersistentState("skipbo:mode", null);
  const [aiConfig, setAiConfig] = usePersistentState("skipbo:aiConfig", null);

  function fullReset() {
    localStorage.removeItem("skipbo:localState");
    localStorage.removeItem("skipbo:localStarted");
    localStorage.removeItem("skipbo:aiState");
    localStorage.removeItem("skipbo:aiConfig");
    localStorage.removeItem("skipbo:amHost");
    setMode(null);
    setAiConfig(null);
  }

  return (
    <GameScreen>
      <GameHeader accent={GAME_ACCENTS.skipbo} rules={RULES.skipbo} title="Skip-Bo" icon={<Layers size={22} color={PAPER} />} onBack={onBack} showResetControls singleAction onNewSetup={fullReset} />
      {mode === null && <ModePicker onPick={setMode} />}
      {mode === "ai" && !aiConfig && <AiSetup onStart={(opponentCount, stockSize, brutal) => setAiConfig({ opponentCount, stockSize, brutal })} />}
      {mode === "ai" && aiConfig && <AiGame opponentCount={aiConfig.opponentCount} stockSize={aiConfig.stockSize} brutal={!!aiConfig.brutal} onLeave={fullReset} />}
      {mode === "online" && <OnlineGame onLeave={() => setMode(null)} />}
    </GameScreen>
  );
}
