import React, { useState } from "react";
import { Printer } from "lucide-react";
import { CREAM, FELT, TERRACOTTA, INK, GOLD, PAPER, fontBrand, fontFun, fontBody } from "./theme.js";

/** Printable table card: open the app with ?affiche to get it (QR code points to the app's address). */
export default function Poster() {
  const [qr, setQr] = useState(null);
  const url = `${window.location.origin}/`;
  React.useEffect(() => {
    import("qrcode").then((Q) => Q.toDataURL(url, { margin: 1, width: 600, color: { dark: "#1f4a3a", light: "#f0e5d1" } })).then(setQr);
  }, [url]);
  return (
    <div style={{ background: CREAM, minHeight: "100vh", ...fontBody }} className="flex flex-col items-center py-6 px-4">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Rowdies:wght@400;700&family=Fredoka:wght@500;600;700&display=swap'); @media print { .no-print { display: none !important; } body { background: ${CREAM}; } @page { margin: 0; size: A5; } }`}</style>
      <div style={{ border: `4px solid ${TERRACOTTA}`, borderRadius: 24, background: CREAM, maxWidth: 420, width: "100%", padding: "28px 24px" }} className="flex flex-col items-center gap-3 text-center">
        <img src="/logo-carrelet.png" alt="" width={84} height={84} style={{ borderRadius: "50%", border: `3px solid ${FELT}` }} />
        <h1 style={{ ...fontBrand, color: TERRACOTTA, fontSize: 40, lineHeight: 1 }}>LE CARRELET</h1>
        <p style={{ ...fontFun, color: FELT, letterSpacing: "0.2em", fontSize: 13, fontWeight: 700 }}>✦ SCANNE & JOUE ✦</p>
        {qr ? <img src={qr} alt="QR code" width={260} height={260} style={{ borderRadius: 12 }} /> : <div style={{ width: 260, height: 260 }} />}
        <p style={{ ...fontFun, color: INK, fontSize: 16, fontWeight: 600 }}>Belote, Uno, Yam's, Time's Up…<br />Jouez entre vous, pendant le repas !</p>
        <p style={{ ...fontBody, color: "#6b5a43", fontSize: 12 }}>Contre l'ordi ou en salon privé avec vos voisins de table.</p>
        <p style={{ ...fontFun, color: TERRACOTTA, fontSize: 12, fontWeight: 700 }}>Chaque moment trouve le Carrelet !</p>
      </div>
      <button onClick={() => window.print()} style={{ background: FELT, color: PAPER, border: `2px solid ${INK}` }} className="no-print mt-5 rounded-full px-5 py-2.5 text-sm font-semibold flex items-center gap-2"><Printer size={16} /> Imprimer / enregistrer en PDF</button>
      <p style={{ color: "#6b5a43", fontSize: 11 }} className="no-print mt-2 text-center">Le QR code pointe vers : {url}</p>
    </div>
  );
}
