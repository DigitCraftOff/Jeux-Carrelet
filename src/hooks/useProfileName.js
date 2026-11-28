import { useState, useEffect, useCallback } from "react";

const KEY = "ludo:profileName";
const EVT = "ludo:profileName:change";
// Pseudos chosen before the app had a single profile — reused once so nobody has to retype theirs.
const LEGACY_KEYS = ["uno:myName", "petitbac-online:myName", "petitbac-ai:myName"];

function clean(raw) {
  return String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, 14);
}

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== null) return clean(JSON.parse(raw)) || null;
    for (const k of LEGACY_KEYS) {
      const v = localStorage.getItem(k);
      if (v !== null) {
        const name = clean(JSON.parse(v));
        if (name) {
          localStorage.setItem(KEY, JSON.stringify(name));
          return name;
        }
      }
    }
  } catch {
    /* storage unavailable */
  }
  return null;
}

/** The player's pseudo, shared by every game and remembered between visits. */
export function useProfileName() {
  const [name, setNameState] = useState(read);

  useEffect(() => {
    const sync = () => setNameState(read());
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const setName = useCallback((value) => {
    const n = clean(value);
    try {
      if (n) localStorage.setItem(KEY, JSON.stringify(n));
      else localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setNameState(n || null);
    window.dispatchEvent(new Event(EVT));
  }, []);

  return [name, setName];
}
