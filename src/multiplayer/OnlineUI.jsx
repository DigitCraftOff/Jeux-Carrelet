import React, { useState } from "react";
import { Wifi, Copy, Check, Loader2, Share2 } from "lucide-react";
import { inviteLink } from "./invite.js";
import { INK, PAPER, PAPER_LINE, FELT, GOLD, fontBody, fontMono } from "../theme.js";

/** A big, ticket-styled room code display with a satisfying copy interaction. */
export function RoomCodeCard({ code }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLink(code);
  const [qr, setQr] = useState(null);
  React.useEffect(() => {
    if (!link) return;
    let alive = true;
    import("qrcode").then((Q) => Q.toDataURL(link, { margin: 1, width: 200, color: { dark: "#1f4a3a", light: "#faf3e4" } })).then((url) => alive && setQr(url)).catch(() => {});
    return () => { alive = false; };
  }, [link]);
  function copy() {
    if (!code) return;
    navigator.clipboard?.writeText(link || code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }
  function share() {
    if (navigator.share && link) navigator.share({ title: "Rejoins ma partie !", text: `Rejoins ma partie au Carrelet (code ${code})`, url: link }).catch(() => {});
    else copy();
  }
  return (
    <div
      style={{
        background: `linear-gradient(160deg, ${FELT} 0%, #073d27 100%)`,
        borderRadius: 18,
        padding: "20px 28px",
        position: "relative",
        overflow: "hidden",
      }}
      className="flex flex-col items-center gap-2"
    >
      <style>{`
        @keyframes room-code-shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
      `}</style>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(115deg, transparent 20%, rgba(255,215,64,0.15) 50%, transparent 80%)",
          backgroundSize: "200% 100%",
          animation: "room-code-shimmer 3.5s ease-in-out infinite",
        }}
      />
      <span style={{ ...fontBody, color: "rgba(250,245,230,0.7)", position: "relative" }} className="text-xs uppercase tracking-widest">
        Code du salon
      </span>
      <span style={{ fontFamily: "'Space Mono', monospace", color: "#fff2c2", fontSize: 44, fontWeight: 700, letterSpacing: 8, position: "relative", textShadow: "0 2px 12px rgba(255,215,64,0.35)" }}>
        {code}
      </span>
      <button
        onClick={copy}
        style={{ background: copied ? GOLD : "rgba(250,245,230,0.15)", color: copied ? INK : PAPER, ...fontBody, position: "relative" }}
        className="rounded-full px-4 py-2 text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all"
      >
        {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "Copié !" : link ? "Copier le lien" : "Copier le code"}
      </button>
      {link && (
        <>
          {qr && <img src={qr} alt="QR code d'invitation" width={150} height={150} style={{ borderRadius: 12, position: "relative", border: "4px solid #faf3e4" }} />}
          <span style={{ ...fontBody, color: "rgba(250,245,230,0.8)", position: "relative" }} className="text-xs text-center">Les autres scannent ce QR code avec leur téléphone</span>
          <button onClick={share} style={{ background: GOLD, color: INK, ...fontBody, position: "relative" }} className="rounded-full px-4 py-2 text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all">
            <Share2 size={13} /> Envoyer l'invitation
          </button>
        </>
      )}
    </div>
  );
}

/** A gently pulsing wifi icon + label, used while actively waiting for a peer to connect. */
export function ConnectingPulse({ label }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <style>{`
        @keyframes pulse-ring { 0% { transform: scale(0.9); opacity: 0.8; } 70% { transform: scale(1.6); opacity: 0; } 100% { opacity: 0; } }
      `}</style>
      <div style={{ position: "relative", width: 44, height: 44 }} className="flex items-center justify-center">
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: FELT, opacity: 0.5, animation: "pulse-ring 1.8s ease-out infinite" }} />
        <div style={{ background: FELT, borderRadius: "50%", width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Wifi size={20} color={PAPER} />
        </div>
      </div>
      <span style={{ ...fontBody, color: "#6b6250" }} className="text-sm text-center">
        {label}
      </span>
    </div>
  );
}

/** A small connected/disconnected chip for showing peer status inline during play. */
export function PeerStatusChip({ connected, code, players, myIndex }) {
  const list = (players || []).map((n, i) => ({ name: n || `Joueur ${i + 1}`, mine: i === myIndex })).filter((p, i) => (players || [])[i] !== undefined);
  return (
    <div className="flex flex-col items-center gap-1.5">
      <PeerStatusChipRow connected={connected} code={code} />
      {list.length > 1 && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {list.map((p, i) => (
            <span
              key={i}
              style={{ background: p.mine ? GOLD : "rgba(255,255,255,0.12)", color: p.mine ? INK : PAPER, ...fontBody, fontSize: 11, fontWeight: 600 }}
              className="rounded-full px-2.5 py-0.5 flex items-center gap-1"
            >
              {p.name}{p.mine ? " (toi)" : ""}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function PeerStatusChipRow({ connected, code }) {
  return (
    <div className="flex items-center gap-2">
      {code && (
        <span style={{ fontFamily: "'Space Mono', monospace", color: PAPER_LINE, letterSpacing: 1 }} className="text-xs flex items-center gap-1">
          <Wifi size={12} /> {code}
        </span>
      )}
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          background: connected ? "#2e7d32" : "#c0392b",
          boxShadow: connected ? "0 0 6px rgba(46,125,50,0.7)" : "0 0 6px rgba(192,57,43,0.7)",
        }}
      />
    </div>
  );
}

/** A consistent spinner for async "connecting…"/"joining…" button states. */
export function ButtonSpinner() {
  return <Loader2 size={15} className="animate-spin" />;
}
