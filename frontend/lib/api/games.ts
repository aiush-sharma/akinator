import { apiFetch } from "./client";
import type {
  GameAnswerResponse,
  GameGuess,
  GameQuestion,
  GameResultPayload,
  GameSessionState,
  LearnPayload,
} from "./types";

/*
 * /api/games* endpoints are defined by the architecture spec but are not implemented
 * in backend/ yet (backend README confirms this). This adapter keeps the frontend wired
 * to the documented contract and tolerates small naming differences.
 *
 * Assumed contract (documented in frontend/README.md):
 * POST   /api/games                         -> { sessionId|id, question|nextQuestion, questionCount? }
 * POST   /api/games/:id/answers             body { questionId, value } (1|0.75|0.5|0.25|0)
 *                                           -> { question|nextQuestion } OR { guess|character, done:true }
 * DELETE /api/games/:id/answers/last        -> { question|previousQuestion, questionCount? }
 * POST   /api/games/:id/result              body { correct: boolean, characterId? }
 *                                           -> { question|nextQuestion? , status? }
 * POST   /api/games/:id/learn               body { name, question, answer, history }
 *                                           -> { ok: true } / submission
 */

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord | null {
  return value && typeof value === "object" ? (value as AnyRecord) : null;
}

function pickString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value;
  }
  return undefined;
}

function pickNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return undefined;
}

function normalizeQuestion(raw: unknown): GameQuestion | undefined {
  if (typeof raw === "string" && raw.trim()) {
    return { id: "", text: raw.trim() };
  }
  const obj = asRecord(raw);
  if (!obj) return undefined;
  const text = pickString(obj.text, obj.question, obj.prompt, obj.label);
  if (!text) return undefined;
  const id = pickString(obj.id, obj._id, obj.questionId) || "";
  return { id, text };
}

function normalizeGuess(raw: unknown): GameGuess | undefined {
  if (typeof raw === "string" && raw.trim()) {
    return { name: raw.trim() };
  }
  const obj = asRecord(raw);
  if (!obj) return undefined;
  const name = pickString(obj.name, obj.characterName, obj.guess);
  if (!name) return undefined;
  const imageUrl = pickString(obj.imageUrl, obj.image, obj.img, obj.photoUrl);
  const id = pickString(obj.id, obj._id, obj.characterId);
  return { id, name, imageUrl };
}

function extractSessionId(data: AnyRecord | null): string | undefined {
  if (!data) return undefined;
  const nestedSession = asRecord(data.session);
  const nestedGame = asRecord(data.game);
  return pickString(
    data.sessionId,
    data.id,
    data._id,
    data.gameId,
    nestedSession?.id,
    nestedSession?._id,
    nestedSession?.sessionId,
    nestedGame?.id,
    nestedGame?._id,
  );
}

function normalizeState(raw: unknown): GameSessionState {
  const data = asRecord(raw) || {};
  const sessionId = extractSessionId(data) || "";

  const questionRaw =
    data.question ?? data.nextQuestion ?? data.currentQuestion ?? data.next;
  const guessRaw =
    data.guess ?? data.character ?? data.result ?? data.prediction;

  let question = normalizeQuestion(questionRaw);
  const guess = normalizeGuess(guessRaw);

  // Some APIs may return the question as a flat string field.
  if (!question && typeof data.question === "string") {
    question = normalizeQuestion({ text: data.question, id: data.questionId });
  }
  if (!question && typeof data.nextQuestionText === "string") {
    question = normalizeQuestion({
      text: data.nextQuestionText,
      id: data.nextQuestionId,
    });
  }

  const questionCount = pickNumber(
    data.questionCount,
    data.questionsAsked,
    data.count,
    data.current,
    data.turn,
  );

  const status = pickString(data.status, data.type, data.kind);
  const done =
    Boolean(data.done) ||
    Boolean(data.finished) ||
    status === "guess" ||
    status === "finished" ||
    status === "done" ||
    (Boolean(guess) && !question);

  return {
    sessionId,
    question,
    guess,
    questionCount,
    done,
  };
}

export async function createGame(): Promise<GameSessionState> {
  const data = await apiFetch<unknown>("/api/games", { method: "POST" });
  const normalized = normalizeState(data);
  if (!normalized.sessionId) {
    throw new Error("The game service did not return a session id.");
  }
  return normalized;
}

export async function submitAnswer(input: {
  sessionId: string;
  questionId: string;
  value: number;
}): Promise<GameAnswerResponse> {
  const data = await apiFetch<unknown>(`/api/games/${input.sessionId}/answers`, {
    method: "POST",
    body: { questionId: input.questionId, value: input.value },
  });
  const normalized = normalizeState(data);
  return {
    question: normalized.question,
    guess: normalized.guess,
    done: normalized.done,
    questionCount: normalized.questionCount,
  };
}

export async function undoAnswer(sessionId: string): Promise<GameAnswerResponse> {
  const data = await apiFetch<unknown>(`/api/games/${sessionId}/answers/last`, {
    method: "DELETE",
  });
  const normalized = normalizeState(data);
  return {
    question: normalized.question,
    guess: normalized.guess,
    done: normalized.done,
    questionCount: normalized.questionCount,
  };
}

export async function submitResult(
  sessionId: string,
  payload: GameResultPayload,
): Promise<GameAnswerResponse> {
  // Send both `correct` and `action` for backend compatibility; contract uses `correct`.
  const body = {
    correct: payload.correct,
    action: payload.correct ? "confirm" : "reject",
    ...(payload.characterId ? { characterId: payload.characterId } : {}),
  };
  const data = await apiFetch<unknown>(`/api/games/${sessionId}/result`, {
    method: "POST",
    body,
  });
  const normalized = normalizeState(data);
  return {
    question: normalized.question,
    guess: normalized.guess,
    done: normalized.done,
    questionCount: normalized.questionCount,
  };
}

export async function submitLearn(sessionId: string, payload: LearnPayload): Promise<unknown> {
  return apiFetch<unknown>(`/api/games/${sessionId}/learn`, {
    method: "POST",
    body: payload,
  });
}
