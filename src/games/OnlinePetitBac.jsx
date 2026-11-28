import React, { useState, useEffect, useRef } from "react";
import { getInvite } from "../multiplayer/invite.js";
import { Wifi, Trophy, Timer as TimerIcon, Check, X, Hand } from "lucide-react";
import Confetti from "../components/Confetti.jsx";
import { useOnlineRoom } from "../multiplayer/useOnlineRoom.js";
import { RoomCodeCard, ConnectingPulse, PeerStatusChip, ButtonSpinner } from "../multiplayer/OnlineUI.jsx";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { useProfileName } from "../hooks/useProfileName.js";
import { INK, PAPER, PAPER_LINE, PAPER_ALT, FELT, GOLD, RED, GREEN_OK, fontDisplay, fontBody, fontMono } from "../theme.js";
import { initPetitBacState, createPetitBacReducer } from "./petitBacEngine.js";
import { CATEGORIES } from "./petitBacWords.js";

const ALL_SEATS = ["A", "B", "C", "D", "E", "F"];
const DEFAULT_NAMES = { A: "Toi", B: "Joueur 2", C: "Joueur 3", D: "Joueur 4", E: "Joueur 5", F: "Joueur 6" };
function seatLabel(seat, mySeat, state) {
  if (seat === mySeat) return "Toi";
  return state?.names?.[seat]?.trim() || DEFAULT_NAMES[seat] || seat;
}

function useCountdown(deadline) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!deadline) return;
    const iv = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(iv);
  }, [deadline]);
  if (!deadline) return 0;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function TableView({ state, dispatch, mySeat, waitingMessage, extraStatus }) {
  const secondsLeft = useCountdown(state.phase === "playing" ? state.deadline : null);

  useEffect(() => {
    if (state.phase === "playing" && secondsLeft === 0) {
      dispatch({ type: "timeUp" });
    }
  }, [state.phase, secondsLeft, dispatch]);

  const myAnswers = state.answers[mySeat] || {};
  const allFilled = CATEGORIES.every((c) => (myAnswers[c.id] || "").trim().length > 0);

  if (state.phase === "gameOver") {
    const maxTotal = Math.max(...Object.values(state.totals));
    const champions = state.seats.filter((s) => state.totals[s] === maxTotal);
    const isTie = champions.length > 1;
    const iWon = !isTie && champions[0] === mySeat;
    const iTied = isTie && champions.includes(mySeat);
    const ranked = [...state.seats].sort((a, b) => state.totals[b] - state.totals[a]);
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-md rounded-2xl card-shadow p-6 flex flex-col items-center gap-4 relative overflow-hidden">
        {(iWon || iTied) && <Confetti count={28} />}
        <Trophy size={32} color={GOLD} />
        <p style={{ ...fontDisplay, fontSize: 26, textAlign: "center" }}>
          {isTie ? `Égalité entre ${champions.map((s) => seatLabel(s, mySeat, state)).join(" et ")} !` : iWon ? "Tu remportes la partie !" : `${seatLabel(champions[0], mySeat, state)} remporte la partie`}
        </p>
        <div className="w-full flex flex-col gap-1.5">
          {ranked.map((s, i) => (
            <div key={s} style={{ background: i === 0 ? FELT : PAPER_ALT, color: i === 0 ? PAPER : INK }} className="rounded-xl px-3 py-2 flex items-center justify-between">
              <span style={fontBody} className="text-sm font-semibold">
                {i + 1}. {seatLabel(s, mySeat, state)}
              </span>
              <span style={fontMono} className="text-sm font-bold">
                {state.totals[s]} pts
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (state.phase === "ready") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-md rounded-2xl card-shadow p-6 flex flex-col items-center gap-4">
        {waitingMessage && (
          <div style={{ background: PAPER_ALT }} className="w-full rounded-lg p-2 text-center">
            <span style={fontBody} className="text-xs">{waitingMessage}</span>
          </div>
        )}
        <p style={{ ...fontDisplay, fontSize: 22, textAlign: "center" }}>
          Manche {state.round} / {state.totalRounds}
        </p>
        <div className="flex flex-wrap gap-2 justify-center">
          {state.seats.map((s) => (
            <span key={s} style={{ background: PAPER_LINE, ...fontMono }} className="rounded-full px-3 py-1 text-xs">
              {seatLabel(s, mySeat, state)}: {state.totals[s]}
            </span>
          ))}
        </div>
        <button onClick={() => dispatch({ type: "startRound" })} style={{ background: RED, color: PAPER, ...fontBody }} className="rounded-xl px-6 py-3 font-semibold active:scale-95 transition">
          Tirer une lettre !
        </button>
      </div>
    );
  }

  if (state.phase === "playing") {
    const filledCount = CATEGORIES.filter((c) => (myAnswers[c.id] || "").trim()).length;
    const progressPct = Math.max(0, Math.min(100, (secondsLeft / 60) * 100));
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-md rounded-2xl card-shadow p-4 flex flex-col items-center gap-3">
        <div className="flex items-center justify-between w-full">
          <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">
            Manche {state.round}/{state.totalRounds} · {filledCount}/{CATEGORIES.length} rempli{filledCount !== 1 ? "es" : "e"}
          </span>
          <div style={{ background: secondsLeft <= 10 ? RED : FELT, color: PAPER }} className="rounded-full px-3 py-1 flex items-center gap-1.5">
            <TimerIcon size={13} />
            <span style={fontMono} className="text-sm font-bold">{secondsLeft}s</span>
          </div>
        </div>
        <div style={{ width: "100%", height: 5, background: PAPER_LINE, borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: `${progressPct}%`, height: "100%", background: secondsLeft <= 10 ? RED : FELT, transition: "width 0.3s linear" }} />
        </div>
        {extraStatus}

        <div style={{ background: FELT, width: 72, height: 72, borderRadius: "50%", boxShadow: `0 0 0 4px rgba(199,123,46,0.15)` }} className="flex items-center justify-center">
          <span style={{ ...fontDisplay, fontSize: 40, color: GOLD }}>{state.letter}</span>
        </div>
        {state.stoppedBy && (
          <span style={{ ...fontBody, color: RED }} className="text-xs font-semibold">
            {seatLabel(state.stoppedBy, mySeat, state)} a crié Stop ! Dernières secondes…
          </span>
        )}

        <div className="w-full flex flex-col gap-2">
          {CATEGORIES.map((c, i) => {
            const filled = (myAnswers[c.id] || "").trim().length > 0;
            return (
              <div key={c.id} className="flex flex-col gap-0.5">
                <span style={{ ...fontBody, color: filled ? GREEN_OK : "#8d7a52", fontSize: 11 }} className="flex items-center gap-1">
                  {filled && <Check size={11} />} {c.label}
                </span>
                <input
                  value={myAnswers[c.id] || ""}
                  onChange={(e) => dispatch({ type: "setAnswer", seat: mySeat, categoryId: c.id, value: e.target.value })}
                  placeholder={`${state.letter}...`}
                  autoFocus={i === 0}
                  style={{ ...fontBody, border: `2px solid ${filled ? GREEN_OK : PAPER_LINE}`, borderRadius: 8, padding: "10px 12px", fontSize: 16 }}
                  className="outline-none"
                />
              </div>
            );
          })}
        </div>

        <button
          onClick={() => dispatch({ type: "stop", seat: mySeat })}
          disabled={!allFilled || !!state.stoppedBy}
          style={{ background: GREEN_OK, color: PAPER, ...fontBody, opacity: !allFilled || state.stoppedBy ? 0.4 : 1 }}
          className="rounded-xl px-5 py-2.5 font-semibold flex items-center gap-2 active:scale-95 transition"
        >
          <Hand size={15} /> Stop !
        </button>
      </div>
    );
  }

  if (state.phase === "reveal") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-lg rounded-2xl card-shadow p-4 flex flex-col gap-3">
        <div className="flex items-center justify-center gap-2">
          <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">
            Lettre tirée :
          </span>
          <span style={{ ...fontDisplay, fontSize: 22, color: FELT }}>{state.letter}</span>
          <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">
            · Manche {state.round}/{state.totalRounds}
          </span>
        </div>
        <p style={{ ...fontBody, color: "#8d7a52" }} className="text-xs text-center">
          Une réponse rouge n'a pas été reconnue dans notre liste pour cette catégorie — touche-la pour la valider si elle est correcte. Une réponse verte a été reconnue automatiquement.
        </p>

        <div className="flex flex-col gap-3">
          {CATEGORIES.map((c) => {
            const roundTotal = state.seats.reduce((sum, s) => sum + (state.scores[s]?.[c.id] ?? 0), 0);
            return (
              <div key={c.id} style={{ background: PAPER_ALT, borderRadius: 12 }} className="p-3 flex flex-col gap-2">
                <span style={{ ...fontDisplay, fontSize: 15, color: FELT }}>{c.label}</span>
                <div className="flex flex-wrap gap-1.5">
                  {state.seats.map((s) => {
                    const ans = state.answers[s]?.[c.id] || "";
                    if (!ans) {
                      return (
                        <div key={s} style={{ background: PAPER, border: `1.5px dashed ${PAPER_LINE}`, borderRadius: 10 }} className="px-2.5 py-1.5 flex flex-col items-center gap-0.5 opacity-50">
                          <span style={{ ...fontBody, fontSize: 10 }}>{seatLabel(s, mySeat, state)}</span>
                          <span style={{ color: "#c4bda3" }}>—</span>
                        </div>
                      );
                    }
                    const valid = state.validity[s]?.[c.id];
                    const pts = state.scores[s]?.[c.id] ?? 0;
                    const isReviewWorthy = state.reviewHints?.[s]?.[c.id] === "real-word";
                    return (
                      <button
                        key={s}
                        onClick={() => dispatch({ type: "toggleValidity", seat: mySeat, categoryId: c.id })}
                        style={{ background: valid ? "rgba(46,125,50,0.1)" : "rgba(198,40,40,0.08)", borderRadius: 10, border: `1.5px solid ${valid ? GREEN_OK : RED}`, minWidth: 76 }}
                        className="px-2.5 py-1.5 flex flex-col items-center gap-0.5 active:scale-95 transition"
                      >
                        <span style={{ ...fontBody, fontSize: 10, color: "#6b6250" }}>{seatLabel(s, mySeat, state)}</span>
                        <span style={{ ...fontBody, fontSize: 13, fontWeight: 600, color: INK }} className="flex items-center gap-1">
                          {ans} {valid && <span title="Correspond à notre liste pour cette catégorie">✓</span>}
                        </span>
                        {!valid && isReviewWorthy && (
                          <span style={{ ...fontBody, fontSize: 9, color: "#a3701e" }} title="C'est un vrai mot français, mais pas dans notre liste pour cette catégorie — à vérifier">
                            mot réel, à vérifier
                          </span>
                        )}
                        <span style={{ ...fontMono, fontSize: 10, color: valid ? "#2e7d32" : "#c62828", fontWeight: 700 }} className="flex items-center gap-0.5">
                          {valid ? <Check size={10} /> : <X size={10} />} {pts}pt{pts !== 1 ? "s" : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ background: FELT }} className="rounded-xl p-3 flex flex-wrap gap-3 justify-center">
          {state.seats.map((s) => (
            <div key={s} className="flex flex-col items-center">
              <span style={{ ...fontBody, color: "rgba(250,245,230,0.75)", fontSize: 10 }}>{seatLabel(s, mySeat, state)}</span>
              <span style={{ ...fontMono, color: GOLD, fontSize: 18, fontWeight: 700 }}>
                {Object.values(state.scores[s] || {}).reduce((a, b) => a + b, 0)}
              </span>
            </div>
          ))}
        </div>

        <button onClick={() => dispatch({ type: "nextRound" })} style={{ background: RED, color: PAPER, ...fontBody }} className="self-center rounded-xl px-6 py-3 font-semibold active:scale-95 transition">
          {state.round >= state.totalRounds ? "Voir le classement final" : "Manche suivante"}
        </button>
      </div>
    );
  }

  return null;
}

function OnlineConfigure({ onCreate, onGoJoin, onBack }) {
  const [playerCount, setPlayerCount] = useState(2);
  const [rounds, setRounds] = useState(5);
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <Wifi size={22} color={PAPER} />
      </div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Créer un salon</p>
      <div className="flex flex-col items-center gap-2 w-full">
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">Combien de joueurs au total ?</span>
        <div className="flex gap-2">
          {[2, 3, 4, 5, 6].map((n) => (
            <button key={n} onClick={() => setPlayerCount(n)} style={{ background: playerCount === n ? FELT : PAPER_LINE, color: playerCount === n ? PAPER : INK, fontFamily: "'Space Mono', monospace" }} className="w-10 h-10 rounded-lg font-bold text-sm">
              {n}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-center gap-2 w-full">
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-xs">Nombre de manches</span>
        <div className="flex gap-2">
          {[3, 5, 8].map((n) => (
            <button key={n} onClick={() => setRounds(n)} style={{ background: rounds === n ? FELT : PAPER_LINE, color: rounds === n ? PAPER : INK, fontFamily: "'Space Mono', monospace" }} className="w-10 h-10 rounded-lg font-bold text-sm">
              {n}
            </button>
          ))}
        </div>
      </div>
      <button onClick={() => onCreate(playerCount, rounds)} style={{ background: RED, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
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
      <button onClick={() => onJoin(code)} disabled={busy || code.length !== 4} style={{ background: RED, color: PAPER, ...fontBody, opacity: busy || code.length !== 4 ? 0.6 : 1 }} className="w-full rounded-xl py-3 font-semibold flex items-center justify-center gap-2">
        {busy && <ButtonSpinner />} {busy ? "Connexion…" : "Rejoindre"}
      </button>
      <button onClick={onBack} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
        Retour
      </button>
      {errorMsg && (
        <span style={{ color: RED, ...fontBody }} className="text-xs text-center">
          {errorMsg}
        </span>
      )}
    </div>
  );
}

function useDictionary() {
  const [dict, setDict] = useState(null);
  useEffect(() => {
    fetch("/ods8.txt")
      .then((r) => r.text())
      .then((text) => setDict(new Set(text.split("\n").map((w) => w.trim()).filter(Boolean))))
      .catch(() => setDict(new Set()));
  }, []);
  return dict;
}

function NicknamePrompt({ onReady }) {
  const [name, setName] = useState("");
  return (
    <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-4 items-center">
      <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
        <Wifi size={22} color={PAPER} />
      </div>
      <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Comment veux-tu t'appeler ?</p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Ton pseudo"
        maxLength={16}
        autoFocus
        style={{ ...fontBody, border: `2px solid ${PAPER_LINE}`, borderRadius: 10, padding: "10px 14px", fontSize: 16, width: "100%" }}
        className="outline-none text-center"
      />
      <button
        onClick={() => onReady(name.trim() || "Joueur")}
        style={{ background: RED, color: PAPER, ...fontBody }}
        className="w-full rounded-xl py-3 font-semibold active:scale-95 transition"
      >
        Continuer
      </button>
    </div>
  );
}

export default function OnlinePetitBac({ onLeave }) {
  const dictionary = useDictionary();
  const [myName, setMyName] = useProfileName();
  const room = useOnlineRoom({
    initialState: null,
    reducer: (state, msg) => {
      if (msg.type === "__init__") return msg.game;
      if (!state) return state;
      return createPetitBacReducer(dictionary)(state, msg);
    },
    maxGuests: 5,
  });
  const [screen, setScreen] = useState(() => (getInvite() ? "join" : "choose"));
  const [amHost, setAmHost] = usePersistentState("petitbac-online:amHost", null);
  const [pendingCount, setPendingCount] = useState(2);
  const [pendingRounds, setPendingRounds] = useState(5);
  const mySeatForName = amHost ? "A" : ALL_SEATS[1 + (room.guestIndex ?? 0)];

  // Once the shared game exists and we know our name, announce it — the reducer
  // just stores it under our own seat, so every device ends up with the same
  // map of seat -> pseudo without the host needing to know guests' names up front.
  React.useEffect(() => {
    if (room.roomData && myName && room.roomData.names?.[mySeatForName] !== myName) {
      room.send({ type: "setName", seat: mySeatForName, name: myName });
    }
  }, [room.roomData, myName, mySeatForName]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (screen === "waiting-guest" && room.roomData) setScreen("playing");
  }, [screen, room.roomData]);

  async function handleCreate(playerCount, rounds) {
    const code = await room.create();
    if (code) {
      setAmHost(true);
      setPendingCount(playerCount);
      setPendingRounds(rounds);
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
  function startGame() {
    const seats = ALL_SEATS.slice(0, pendingCount);
    room.send({ type: "__init__", game: initPetitBacState(seats, pendingRounds) });
    setScreen("playing");
  }
  function cancelToChoose() {
    room.leave();
    setAmHost(null);
    setScreen("choose");
  }

  if (!dictionary) {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex items-center justify-center gap-2 text-center">
        <ButtonSpinner />
        <span style={fontBody} className="text-sm">Chargement…</span>
      </div>
    );
  }

  if (!myName) {
    return <NicknamePrompt onReady={setMyName} />;
  }

  if (screen === "choose") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col gap-3 items-center">
        <div style={{ background: FELT, width: 52, height: 52, borderRadius: "50%" }} className="flex items-center justify-center">
          <Wifi size={22} color={PAPER} />
        </div>
        <p style={{ ...fontDisplay, fontSize: 24, textAlign: "center" }}>Jouer en ligne</p>
        <button onClick={() => setScreen("configure")} style={{ background: FELT, color: PAPER, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
          Créer un salon
        </button>
        <button onClick={() => setScreen("join")} style={{ background: PAPER_LINE, color: INK, ...fontBody }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
          Rejoindre avec un code
        </button>
      </div>
    );
  }
  if (screen === "configure") return <OnlineConfigure onCreate={handleCreate} onGoJoin={() => setScreen("join")} onBack={() => setScreen("choose")} />;
  if (screen === "join") return <OnlineJoinForm onJoin={handleJoin} onBack={() => setScreen("choose")} busy={room.status === "joining"} errorMsg={room.error} />;

  if (screen === "waiting-host") {
    const stillNeeded = pendingCount - 1 - room.guestCount;
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-5">
        <RoomCodeCard code={room.code} />
        <span style={{ ...fontBody, color: "#6b6250" }} className="text-sm text-center">
          {room.guestCount}/{pendingCount - 1} autres joueurs connectés
        </span>
        <button onClick={startGame} disabled={stillNeeded > 0} style={{ background: RED, color: PAPER, ...fontBody, opacity: stillNeeded > 0 ? 0.5 : 1 }} className="w-full rounded-xl py-3 font-semibold active:scale-95 transition">
          {stillNeeded > 0 ? `En attente de ${stillNeeded} joueur(s) de plus…` : "Commencer la partie"}
        </button>
        <button onClick={cancelToChoose} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
          Retour
        </button>
      </div>
    );
  }

  if (screen === "waiting-guest") {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 flex flex-col items-center gap-5">
        <ConnectingPulse label="Connecté ! En attente que l'hôte lance la partie…" />
        <button onClick={cancelToChoose} style={{ background: "transparent", color: "#9a9080", ...fontBody }} className="text-xs">
          Retour
        </button>
      </div>
    );
  }

  if (!room.roomData) {
    return (
      <div style={{ background: PAPER, color: INK }} className="w-full max-w-sm rounded-2xl card-shadow p-6 text-center">
        <span style={fontBody} className="text-sm">Chargement de la partie…</span>
      </div>
    );
  }

  const mySeat = amHost ? "A" : ALL_SEATS[1 + (room.guestIndex ?? 0)];

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <PeerStatusChip connected code={room.code} players={room.playerNames} myIndex={room.myIndex} />
      <TableView state={room.roomData} dispatch={room.send} mySeat={mySeat} />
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
