"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { GameAnswer, GameGuess, GameQuestion } from "@/lib/api/types";

const STORAGE_KEY = "mindspark-game-session-v1";

export type StoredAnswer = GameAnswer & { text: string };

export type GameSession = {
  sessionId: string;
  currentQuestion: GameQuestion | null;
  currentGuess: GameGuess | null;
  answers: StoredAnswer[];
  rejectedCharacterIds: string[];
  rejectionCount: number;
  questionCount: number;
  maxQuestions: number;
  status: "idle" | "playing" | "guess" | "finished";
  lastCharacterName?: string;
  lastQuestionsCount?: number;
};

type GameContextValue = {
  session: GameSession | null;
  hydrated: boolean;
  setSession: (session: GameSession | null) => void;
  updateSession: (updater: (prev: GameSession) => GameSession) => void;
  clearSession: () => void;
  recordResult: (result: { characterName: string; questionsCount: number }) => void;
};

const GameContext = createContext<GameContextValue | null>(null);

// External store backed by sessionStorage, read safely during hydration via useSyncExternalStore.
const listeners = new Set<() => void>();
let currentSnapshot: GameSession | null = null;
let initialized = false;

function emit() {
  listeners.forEach((listener) => listener());
}

function readStorage(): GameSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameSession;
    if (!parsed || typeof parsed !== "object" || typeof parsed.sessionId !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getSnapshot(): GameSession | null {
  if (!initialized) {
    currentSnapshot = readStorage();
    initialized = true;
  }
  return currentSnapshot;
}

function getServerSnapshot(): GameSession | null {
  return null;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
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

function writeSession(next: GameSession | null) {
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

function subscribeHydrated(): () => void {
  return () => {};
}

function getHydratedSnapshot(): boolean {
  return true;
}

function getServerHydratedSnapshot(): boolean {
  return false;
}

export function createEmptySession(input: {
  sessionId: string;
  question?: GameQuestion | null;
  guess?: GameGuess | null;
  questionCount?: number;
}): GameSession {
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

export function GameProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );

  const setSession = useCallback((next: GameSession | null) => {
    writeSession(next);
  }, []);

  const updateSession = useCallback((updater: (prev: GameSession) => GameSession) => {
    const prev = getSnapshot();
    if (!prev) return;
    const next = updater(prev);
    writeSession(next);
  }, []);

  const clearSession = useCallback(() => {
    writeSession(null);
  }, []);

  const recordResult = useCallback((result: { characterName: string; questionsCount: number }) => {
    const prev = getSnapshot();
    const next: GameSession = prev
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

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return ctx;
}
