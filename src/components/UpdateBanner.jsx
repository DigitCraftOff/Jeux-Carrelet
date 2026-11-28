import React from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { RefreshCw } from "lucide-react";
import { PAPER, GOLD, fontBody } from "../theme.js";

/**
 * Checks for a newly deployed version of the app (every 60s, and whenever the
 * tab regains focus) and shows a small, dismissible banner instead of
 * silently keeping the old cached code — without this, fixing a bug and
 * redeploying can look like "the fix didn't work" to someone whose browser
 * is still quietly serving the previous build.
 */
export default function UpdateBanner() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(swUrl, registration) {
      if (!registration) return;
      const checkForUpdate = () => registration.update().catch(() => {});
      setInterval(checkForUpdate, 60 * 1000);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") checkForUpdate();
      });
    },
  });

  // On the home screen nothing can be lost, so apply the new version straight away
  // (mid-game a reload would cut an online room, so there we only show the banner).
  React.useEffect(() => {
    if (!needRefresh) return;
    let screen = "home";
    try { screen = JSON.parse(localStorage.getItem("ludo:screen") || '"home"'); } catch { /* default */ }
    if (screen === "home") updateServiceWorker(true);
  }, [needRefresh]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!needRefresh) return null;

  return (
    <div
      style={{ background: GOLD, color: "#1c2019", zIndex: 9999 }}
      className="fixed bottom-3 left-1/2 -translate-x-1/2 rounded-full px-4 py-2.5 flex items-center gap-2 shadow-lg"
    >
      <span style={fontBody} className="text-xs font-semibold">
        Une nouvelle version est disponible
      </span>
      <button
        onClick={() => updateServiceWorker(true)}
        style={{ background: "#1c2019", color: PAPER, ...fontBody }}
        className="rounded-full px-3 py-1 text-xs font-semibold flex items-center gap-1 active:scale-95 transition"
      >
        <RefreshCw size={12} /> Mettre à jour
      </button>
    </div>
  );
}
