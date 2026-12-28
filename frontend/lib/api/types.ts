export type ApiErrorShape = {
  status: number;
  message: string;
  details?: unknown;
};

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export type AdminStats = {
  characters: number;
  questions: number;
  pending: number;
};

export type Character = {
  _id: string;
  name: string;
  imageUrl?: string;
  answers?: Record<string, number>;
  timesPlayed?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type Question = {
  _id: string;
  text: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type Submission = {
  _id: string;
  name: string;
  question?: string;
  answer?: number;
  history?: Array<{ questionId: string; value: number }>;
  status: "pending" | "approved" | "rejected";
  createdAt?: string;
  updatedAt?: string;
};

export type LoginResponse = {
  token: string;
};

export type SubmissionReviewResponse =
  | Submission
  | {
      submission: Submission;
      character: Character;
    };

// Game-facing normalized types (backend /api/games* is not implemented yet).
export type GameQuestion = {
  id: string;
  text: string;
};

export type GameGuess = {
  id?: string;
  name: string;
  imageUrl?: string;
};

export type GameAnswer = {
  questionId: string;
  value: number;
  text?: string;
};

export type GameSessionState = {
  sessionId: string;
  question?: GameQuestion;
  guess?: GameGuess;
  questionCount?: number;
  done?: boolean;
};

export type GameAnswerResponse = {
  question?: GameQuestion;
  guess?: GameGuess;
  done?: boolean;
  questionCount?: number;
};

export type GameResultPayload = {
  correct: boolean;
  characterId?: string;
};

export type LearnPayload = {
  name: string;
  question?: string;
  answer: number;
  history: Array<{ questionId: string; value: number }>;
};
