import React, { lazy, Suspense, useState } from "react";
import GameScreen from "./components/GameScreen.jsx";
import NicknamePrompt from "./components/NicknamePrompt.jsx";
import { useProfileName } from "./hooks/useProfileName.js";
import { usePersistentState } from "./hooks/usePersistentState.js";
import Home from "./Home.jsx";
import UpdateBanner from "./components/UpdateBanner.jsx";
import { PAPER, fontBody } from "./theme.js";
import { setCurrentGame, clearInvite } from "./multiplayer/invite.js";
import Poster from "./Poster.jsx";

// Each game's code only downloads when the person actually opens it, instead of
// everyone paying for all the games' code just to see the home screen.
const SCREENS = {
  yams: lazy(() => import("./games/Yams.jsx")),
  tarot: lazy(() => import("./games/Tarot.jsx")),
  belote: lazy(() => import("./games/Belote.jsx")),
  rami: lazy(() => import("./games/Rami.jsx")),
  skyjo: lazy(() => import("./games/Skyjo.jsx")),
  uno: lazy(() => import("./games/Uno.jsx")),
  president: lazy(() => import("./games/President.jsx")),
  puissance4: lazy(() => import("./games/Puissance4.jsx")),
  morpion: lazy(() => import("./games/Morpion.jsx")),
  dames: lazy(() => import("./games/Dames.jsx")),
  timesup: lazy(() => import("./games/TimesUp.jsx")),
  skipbo: lazy(() => import("./games/SkipBo.jsx")),
  petitbac: lazy(() => import("./games/PetitBac.jsx")),
};

function LoadingScreen() {
  return (
    <div style={{ minHeight: "100vh", background: "radial-gradient(ellipse at top, #1f4a3a 0%, #163528 100%)" }} className="flex items-center justify-center">
      <span style={{ ...fontBody, color: PAPER }} className="text-sm opacity-80">
        Chargement…
      </span>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = usePersistentState("ludo:screen", "home");
  const [profileName, setProfileName] = useProfileName();
  const [skippedName, setSkippedName] = useState(false);
  React.useEffect(() => { setCurrentGame(screen === "home" ? null : screen); }, [screen]);

  if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("affiche")) return <Poster />;

  if (screen === "home" || !SCREENS[screen]) {
    return (
      <>
        <Home onSelect={(id) => setScreen(id)} />
        <UpdateBanner />
      </>
    );
  }

  // Entering a game with no pseudo yet: ask once, so every game can tell players apart.
  if (!profileName && !skippedName) {
    return (
      <GameScreen>
        <NicknamePrompt
          onReady={setProfileName}
          onSkip={() => setSkippedName(true)}
          subtitle="Ton pseudo sera retenu pour tous les jeux et visible des autres joueurs en ligne."
        />
      </GameScreen>
    );
  }

  const GameComponent = SCREENS[screen];
  return (
    <>
      <Suspense fallback={<LoadingScreen />}>
        <GameComponent onBack={() => { clearInvite(); setScreen("home"); }} />
      </Suspense>
      <UpdateBanner />
    </>
  );
}
