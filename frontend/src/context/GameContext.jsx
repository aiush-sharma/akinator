import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

const STORAGE_KEY = "mindspark-game-session-v1";

const GameContext = createContext(null);

// External store backed by sessionStorage, read safely during hydration via useSyncExternalStore.
const listeners = new Set();
let currentSnapshot = null;
let initialized = false;

function emit() {
  listeners.forEach((listener) => listener());
}

function readStorage() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || typeof parsed.sessionId !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getSnapshot() {
  if (!initialized) {
    currentSnapshot = readStorage();
    initialized = true;
  }
  return currentSnapshot;
}

function getServerSnapshot() {
  return null;
}

function subscribe(callback) {
  listeners.add(callback);
  const onStorage = (event) => {
    if (event.key !== STORAGE_KEY) return;
    currentSnapshot = readStorage();
    emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function writeSession(next) {
  initialized = true;
  currentSnapshot = next;
  try {
    if (!next) window.sessionStorage.removeItem(STORAGE_KEY);
    else window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage failures (private mode/quota)
  }
  emit();
}

function subscribeHydrated() {
  return () => {};
}

function getHydratedSnapshot() {
  return true;
}

function getServerHydratedSnapshot() {
  return false;
}

export function createEmptySession(input) {
  const hasGuess = Boolean(input.guess);
  const hasQuestion = Boolean(input.question);
  return {
    sessionId: input.sessionId,
    currentQuestion: input.question ?? null,
    currentGuess: input.guess ?? null,
    answers: [],
    rejectedCharacterIds: [],
    rejectionCount: 0,
    questionCount: input.questionCount ?? (hasQuestion || hasGuess ? 1 : 0),
    maxQuestions: 20,
    status: hasGuess ? "guess" : "playing",
  };
}

export function GameProvider({ children }) {
  const session = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );

  const setSession = useCallback((next) => {
    writeSession(next);
  }, []);

  const updateSession = useCallback((updater) => {
    const prev = getSnapshot();
    if (!prev) return;
    const next = updater(prev);
    writeSession(next);
  }, []);

  const clearSession = useCallback(() => {
    writeSession(null);
  }, []);

  const recordResult = useCallback((result) => {
    const prev = getSnapshot();
    const next = prev
      ? {
          ...prev,
          status: "finished",
          lastCharacterName: result.characterName,
          lastQuestionsCount: result.questionsCount,
        }
      : {
          sessionId: "",
          currentQuestion: null,
          currentGuess: null,
          answers: [],
          rejectedCharacterIds: [],
          rejectionCount: 0,
          questionCount: result.questionsCount,
          maxQuestions: 20,
          status: "finished",
          lastCharacterName: result.characterName,
          lastQuestionsCount: result.questionsCount,
        };
    writeSession(next);
  }, []);

  const value = useMemo(
    () => ({ session, hydrated, setSession, updateSession, clearSession, recordResult }),
    [session, hydrated, setSession, updateSession, clearSession, recordResult],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return ctx;
}
