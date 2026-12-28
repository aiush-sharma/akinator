#!/usr/bin/env node
/**
 * MindSpark MOCK API server — zero-dependency, in-memory fake backend.
 *
 * Run from the repo root:
 *   node scripts/mock-server.mjs
 *
 * Only Node built-ins are used. Data lives in memory and resets on restart.
 * The real backend/ and MongoDB are never started or touched.
 */
import http from "node:http";
import { randomBytes } from "node:crypto";

const PORT = Number(process.env.MOCK_PORT || 8000);
const DELAY_MS = Math.max(0, Number(process.env.MOCK_DELAY_MS ?? 180) || 0);
const QUESTIONS_BEFORE_GUESS = Math.max(
  1,
  Number(process.env.MOCK_QUESTIONS_BEFORE_GUESS ?? 4) || 4,
);
const PAGE_SIZE = 20;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const hexId = (n) => "64b0" + String(n).padStart(20, "0");
const newId = () => randomBytes(12).toString("hex");
const qId = (n) => hexId(n);

function avatarDataUrl(name, color) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="300" viewBox="0 0 240 300">` +
    `<rect width="240" height="300" fill="${color}"/>` +
    `<circle cx="120" cy="112" r="52" fill="rgba(255,255,255,0.18)"/>` +
    `<text x="120" y="130" text-anchor="middle" font-family="sans-serif" font-size="54" font-weight="700" fill="#ffffff">${initials}</text>` +
    `<text x="120" y="252" text-anchor="middle" font-family="sans-serif" font-size="18" fill="rgba(255,255,255,0.85)">MindSpark</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// ---------------------------------------------------------------------------
// In-memory seed data (26 questions, 26 characters, 6 pending submissions)
// ---------------------------------------------------------------------------

const QUESTION_TEXTS = [
  "Is your character a real person?",
  "Is your character from a video game?",
  "Is your character from an anime or manga?",
  "Does your character have superpowers?",
  "Is your character a wizard or magic user?",
  "Is your character from a movie?",
  "Is your character fictional?",
  "Is your character male?",
  "Is your character a robot or android?",
  "Does your character wear a mask or helmet?",
  "Is your character from a book or comic?",
  "Is your character known for sports?",
  "Can your character fly?",
  "Is your character an animal or creature?",
  "Is your character a villain?",
  "Does your character use a weapon or sword?",
  "Is your character a detective or investigator?",
  "Is your character a teenager?",
  "Is your character associated with technology or science?",
  "Is your character a royal or ruler?",
  "Does your character live in a fantasy world?",
  "Is your character mostly known for music or entertainment?",
  "Does your character have a distinctive costume or outfit?",
  "Is your character based on a myth or legend?",
  "Is your character from a TV series?",
  "Is your character a hero or protagonist?",
];

const SEED_TIME = Date.now();
const isoAgo = (minutes) => new Date(SEED_TIME - minutes * 60_000).toISOString();

const questions = QUESTION_TEXTS.map((text, index) => {
  const ts = isoAgo(500 - index);
  return {
    _id: qId(index + 1),
    text,
    active: true,
    createdAt: ts,
    updatedAt: ts,
  };
});

// Answers use 1-based question numbers from QUESTION_TEXTS; unspecified ones score as 0.5.
// Roughly half the characters have an inline SVG avatar and half omit imageUrl to exercise
// GuessCard's missing-image placeholder.
const CHARACTER_SEEDS = [
  { name: "Sherlock Holmes", color: "#4f46e5", avatar: true, answers: { 1: 0, 6: 0.5, 7: 1, 8: 1, 11: 1, 16: 0.25, 17: 1, 19: 0.6, 23: 1, 26: 1 } },
  { name: "Pikachu", color: "#eab308", avatar: false, answers: { 1: 0, 2: 1, 3: 1, 4: 0.75, 7: 1, 8: 0.5, 13: 0.25, 14: 1, 23: 1, 26: 1 } },
  { name: "Harry Potter", color: "#7c3aed", avatar: true, answers: { 1: 0, 5: 1, 6: 1, 7: 1, 8: 1, 11: 1, 16: 0.75, 18: 0.9, 20: 0.25, 21: 1, 26: 1 } },
  { name: "Naruto Uzumaki", color: "#ea580c", avatar: false, answers: { 1: 0, 3: 1, 4: 1, 7: 1, 8: 1, 13: 0.25, 16: 0.75, 18: 0.85, 21: 1, 23: 1, 26: 1 } },
  { name: "Batman", color: "#1e293b", avatar: true, answers: { 1: 0, 6: 1, 7: 1, 8: 1, 10: 1, 11: 1, 15: 0.25, 16: 0.5, 19: 0.85, 23: 1, 26: 1 } },
  { name: "Spider-Man", color: "#dc2626", avatar: false, answers: { 1: 0, 4: 1, 6: 1, 7: 1, 8: 1, 10: 1, 13: 0.6, 18: 0.85, 23: 1, 26: 1 } },
  { name: "Mario", color: "#b91c1c", avatar: true, answers: { 1: 0, 2: 1, 7: 1, 8: 1, 13: 0.1, 14: 0.2, 23: 1, 26: 1 } },
  { name: "Link", color: "#15803d", avatar: false, answers: { 1: 0, 2: 1, 5: 0.4, 7: 1, 8: 1, 16: 1, 20: 0.5, 21: 1, 23: 1, 26: 1 } },
  { name: "Son Goku", color: "#f97316", avatar: true, answers: { 1: 0, 3: 1, 4: 1, 7: 1, 8: 1, 13: 1, 16: 0.4, 23: 1, 26: 1 } },
  { name: "Darth Vader", color: "#18181b", avatar: false, answers: { 1: 0, 6: 1, 7: 1, 8: 1, 10: 1, 13: 0.1, 15: 1, 16: 1, 19: 0.7, 23: 1 } },
  { name: "Tony Stark", color: "#b45309", avatar: true, answers: { 1: 0, 4: 0.3, 6: 1, 7: 1, 8: 1, 13: 0.2, 19: 1, 23: 1, 26: 1 } },
  { name: "Elsa", color: "#0891b2", avatar: false, answers: { 1: 0, 4: 1, 5: 1, 6: 1, 7: 1, 8: 0, 18: 0.5, 20: 1, 21: 0.7, 23: 1, 26: 1 } },
  { name: "Mickey Mouse", color: "#6d28d9", avatar: true, answers: { 1: 0, 6: 1, 7: 1, 8: 1, 14: 1, 22: 1, 23: 1, 26: 1 } },
  { name: "Hercules", color: "#ca8a04", avatar: false, answers: { 1: 0, 4: 1, 6: 0.6, 7: 1, 8: 1, 16: 0.6, 20: 0.3, 24: 1, 26: 1 } },
  { name: "Monkey D. Luffy", color: "#dc2626", avatar: true, answers: { 1: 0, 3: 1, 4: 1, 7: 1, 8: 1, 13: 0.1, 16: 0.4, 18: 0.85, 23: 1, 26: 1 } },
  { name: "Levi Ackerman", color: "#334155", avatar: false, answers: { 1: 0, 3: 1, 7: 1, 8: 1, 16: 1, 23: 1, 24: 0.2, 25: 0.8, 26: 1 } },
  { name: "Thor", color: "#2563eb", avatar: true, answers: { 1: 0, 4: 1, 6: 1, 7: 1, 8: 1, 13: 1, 16: 0.8, 20: 1, 24: 1, 26: 1 } },
  { name: "Gandalf", color: "#64748b", avatar: false, answers: { 1: 0, 5: 1, 6: 1, 7: 1, 8: 1, 11: 1, 16: 0.75, 21: 1, 23: 1, 24: 0.5, 26: 1 } },
  { name: "Frodo Baggins", color: "#16a34a", avatar: true, answers: { 1: 0, 6: 1, 7: 1, 8: 1, 11: 1, 16: 0.4, 19: 0.2, 21: 1, 26: 1 } },
  { name: "L Lawliet", color: "#475569", avatar: false, answers: { 1: 0, 3: 1, 4: 0, 7: 1, 8: 1, 17: 1, 22: 0.2, 26: 0.8 } },
  { name: "Light Yagami", color: "#9333ea", avatar: true, answers: { 1: 0, 3: 1, 4: 0, 7: 1, 8: 1, 15: 0.9, 17: 0.5, 18: 0.9, 19: 0.7, 26: 0.25 } },
  { name: "Albert Einstein", color: "#0d9488", avatar: false, answers: { 1: 1, 7: 0, 8: 1, 12: 0, 18: 0, 19: 1, 22: 0.1, 24: 0.2, 26: 0.8 } },
  { name: "Lionel Messi", color: "#0284c7", avatar: true, answers: { 1: 1, 7: 0, 8: 1, 12: 1, 18: 0, 19: 0.1, 22: 0.2, 26: 0.8 } },
  { name: "Cristiano Ronaldo", color: "#be123c", avatar: false, answers: { 1: 1, 7: 0, 8: 1, 12: 1, 18: 0, 19: 0.1, 22: 0.25, 23: 0.7, 26: 0.8 } },
  { name: "Taylor Swift", color: "#db2777", avatar: true, answers: { 1: 1, 7: 0, 8: 0, 12: 0, 18: 0, 19: 0.1, 22: 1, 26: 0.8 } },
  { name: "Master Chief", color: "#0f766e", avatar: false, answers: { 1: 0, 2: 1, 4: 0.35, 7: 1, 8: 1, 10: 1, 16: 1, 19: 0.8, 23: 1, 26: 1 } },
];

function expandAnswers(answerMap) {
  const result = {};
  for (const [num, value] of Object.entries(answerMap)) {
    const index = Number(num);
    if (index >= 1 && index <= questions.length) {
      result[qId(index)] = value;
    }
  }
  return result;
}

const characters = CHARACTER_SEEDS.map((seed, index) => {
  const ts = isoAgo(400 - index);
  const doc = {
    _id: hexId(101 + index),
    name: seed.name,
    answers: expandAnswers(seed.answers),
    timesPlayed: (index * 7) % 19,
    createdAt: ts,
    updatedAt: ts,
  };
  if (seed.avatar) doc.imageUrl = avatarDataUrl(seed.name, seed.color);
  return doc;
});

const SUBMISSION_SEEDS = [
  { name: "Saitama", question: "Is your character bald?", answer: 1, history: [[1, 0], [3, 1], [4, 1], [8, 1]] },
  { name: "Rick Sanchez", question: "Is your character a scientist?", answer: 1, history: [[1, 0], [7, 1], [8, 1], [19, 1]] },
  { name: "Wednesday Addams", question: "Does your character attend a school for supernatural kids?", answer: 1, history: [[1, 0], [6, 0.5], [7, 1], [8, 0]] },
  { name: "Katniss Everdeen", question: "Does your character use a bow and arrow?", answer: 1, history: [[1, 0], [6, 1], [8, 0], [16, 1]] },
  { name: "Ada Lovelace", question: "Is your character a pioneer of computing?", answer: 1, history: [[1, 1], [8, 0], [19, 1], [22, 0.1]] },
  { name: "Goku Black", question: "Is your character a villain?", answer: 1, history: [[1, 0], [3, 1], [4, 1], [15, 1]] },
];

const submissions = SUBMISSION_SEEDS.map((seed, index) => {
  const ts = isoAgo(60 - index * 5);
  return {
    _id: hexId(201 + index),
    name: seed.name,
    question: seed.question,
    answer: seed.answer,
    history: seed.history.map(([num, value]) => ({ questionId: qId(num), value })),
    status: "pending",
    createdAt: ts,
    updatedAt: ts,
  };
});

const sessions = new Map();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function send(res, status, body, req, startedAt) {
  const headers = { ...CORS_HEADERS };
  let payload;
  if (status !== 204 && body !== undefined) {
    headers["Content-Type"] = "application/json; charset=utf-8";
    payload = JSON.stringify(body);
    headers["Content-Length"] = Buffer.byteLength(payload);
  }
  res.writeHead(status, headers);
  res.end(payload);
  console.log(`${req.method} ${req.url} -> ${status} (${Date.now() - startedAt}ms)`);
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1_000_000) throw new HttpError(400, "Payload too large");
    chunks.push(chunk);
  }
  if (size === 0) return {};
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
}

function requireAdmin(req) {
  const header = req.headers.authorization;
  if (typeof header !== "string" || !/^Bearer\s+\S+/i.test(header.trim())) {
    throw new HttpError(401, "Login required");
  }
  const token = header.trim().replace(/^Bearer\s+/i, "");
  if (token.toLowerCase().startsWith("expired")) {
    throw new HttpError(401, "Invalid or expired token");
  }
}

function sortNewestFirst(items) {
  return [...items].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b._id.localeCompare(a._id),
  );
}

function paginate(items, page) {
  const start = (page - 1) * PAGE_SIZE;
  return sortNewestFirst(items).slice(start, start + PAGE_SIZE);
}

function getPage(url) {
  const parsed = Number(url.searchParams.get("page"));
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function requireNonEmptyString(value, message) {
  if (typeof value !== "string" || !value.trim()) throw new HttpError(400, message);
  return value.trim();
}

function questionPayload(questionId) {
  const found = questions.find((q) => q._id === questionId);
  if (!found) return null;
  return { _id: found._id, id: found._id, text: found.text };
}

function activeQuestions() {
  return questions.filter((q) => q.active);
}

function nextUnaskedQuestion(session) {
  return activeQuestions().find((q) => !session.asked.includes(q._id)) || null;
}

function pickBestGuess(session) {
  const candidates = characters.filter((c) => !session.rejectedIds.includes(c._id));
  const pool = candidates.length > 0 ? candidates : characters;
  let best = null;
  let bestScore = -Infinity;
  for (const character of pool) {
    let score = 0;
    for (const answer of session.history) {
      const expected = character.answers?.[answer.questionId] ?? 0.5;
      score += 1 - Math.abs(expected - answer.value);
    }
    if (score > bestScore) {
      bestScore = score;
      best = character;
    }
  }
  return best;
}

function guessPayload(character, session) {
  session.lastGuessId = character._id;
  return {
    sessionId: session.id,
    guess: {
      _id: character._id,
      id: character._id,
      name: character.name,
      ...(character.imageUrl ? { imageUrl: character.imageUrl } : {}),
    },
    questionCount: session.history.length,
    done: true,
    status: "guess",
  };
}

function questionResponse(session, question) {
  return {
    sessionId: session.id,
    question: questionPayload(question._id),
    questionCount: session.history.length + 1,
    done: false,
    status: "question",
  };
}

// ---------------------------------------------------------------------------
// Admin handlers
// ---------------------------------------------------------------------------

function handleAdminLogin(body) {
  const email = body.email;
  const password = body.password;
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    throw new HttpError(400, "Email and password are required");
  }
  if (password === "wrong") {
    throw new HttpError(401, "Wrong email or password");
  }
  return { status: 200, body: { token: "mock-admin-jwt-token" } };
}

function handleAdminStats() {
  return {
    status: 200,
    body: {
      characters: characters.length,
      questions: questions.length,
      pending: submissions.filter((s) => s.status === "pending").length,
    },
  };
}

function handleListSubmissions() {
  const pending = submissions
    .filter((s) => s.status === "pending")
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .slice(0, 100);
  return { status: 200, body: pending };
}

function handleReviewSubmission(id, body) {
  const action = body.action;
  if (action !== "approve" && action !== "reject") {
    throw new HttpError(400, "action must be approve or reject");
  }
  const sub = submissions.find((s) => s._id === id && s.status === "pending");
  if (!sub) throw new HttpError(404, "Pending submission not found");

  const now = new Date().toISOString();
  sub.status = action === "approve" ? "approved" : "rejected";
  sub.updatedAt = now;
  if (action === "reject") return { status: 200, body: sub };

  // Mirror backend/controllers/submissionController.js approve behavior.
  const answers = {};
  for (const entry of sub.history || []) {
    if (entry && entry.questionId) answers[entry.questionId] = Number(entry.value);
  }
  if (sub.question) {
    const text = String(sub.question).trim();
    let question = questions.find((q) => q.text.toLowerCase() === text.toLowerCase());
    if (!question) {
      question = {
        _id: newId(),
        text,
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      questions.push(question);
    }
    answers[question._id] = typeof sub.answer === "number" ? sub.answer : 0.5;
  }

  let character = characters.find((c) => c.name.toLowerCase() === sub.name.toLowerCase());
  if (character) {
    character.answers = { ...character.answers, ...answers };
    character.updatedAt = now;
  } else {
    character = {
      _id: newId(),
      name: sub.name,
      answers,
      timesPlayed: 0,
      createdAt: now,
      updatedAt: now,
    };
    characters.push(character);
  }
  return { status: 200, body: { submission: sub, character } };
}

function sanitizeAnswers(value) {
  if (value === undefined) return undefined;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "answers must be an object");
  }
  const answers = {};
  for (const [key, raw] of Object.entries(value)) {
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 0 && num <= 1) answers[key] = num;
  }
  return answers;
}

function handleListResource(resource, url) {
  const items = resource === "characters" ? characters : questions;
  return { status: 200, body: paginate(items, getPage(url)) };
}

function handleCreateResource(resource, body) {
  const now = new Date().toISOString();
  if (resource === "characters") {
    const name = requireNonEmptyString(body.name, "Name is required");
    if (characters.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      throw new HttpError(409, "Already exists");
    }
    const doc = {
      _id: newId(),
      name,
      answers: sanitizeAnswers(body.answers) ?? {},
      timesPlayed: 0,
      createdAt: now,
      updatedAt: now,
    };
    if (typeof body.imageUrl === "string" && body.imageUrl.trim()) {
      doc.imageUrl = body.imageUrl.trim();
    }
    characters.push(doc);
    return { status: 201, body: doc };
  }

  const text = requireNonEmptyString(body.text, "Text is required");
  if (questions.some((q) => q.text.toLowerCase() === text.toLowerCase())) {
    throw new HttpError(409, "Already exists");
  }
  const doc = {
    _id: newId(),
    text,
    active: typeof body.active === "boolean" ? body.active : true,
    createdAt: now,
    updatedAt: now,
  };
  questions.push(doc);
  return { status: 201, body: doc };
}

function handleUpdateResource(resource, id, body) {
  const items = resource === "characters" ? characters : questions;
  const doc = items.find((item) => item._id === id);
  if (!doc) throw new HttpError(404, "Not found");

  if (resource === "characters") {
    if (body.name !== undefined) {
      const name = requireNonEmptyString(body.name, "Name is required");
      if (characters.some((c) => c._id !== id && c.name.toLowerCase() === name.toLowerCase())) {
        throw new HttpError(409, "Already exists");
      }
      doc.name = name;
    }
    if (body.imageUrl !== undefined) {
      if (typeof body.imageUrl === "string" && body.imageUrl.trim()) {
        doc.imageUrl = body.imageUrl.trim();
      } else {
        delete doc.imageUrl;
      }
    }
    const answers = sanitizeAnswers(body.answers);
    if (answers !== undefined) doc.answers = answers;
  } else {
    if (body.text !== undefined) {
      const text = requireNonEmptyString(body.text, "Text is required");
      if (questions.some((q) => q._id !== id && q.text.toLowerCase() === text.toLowerCase())) {
        throw new HttpError(409, "Already exists");
      }
      doc.text = text;
    }
    if (body.active !== undefined) {
      if (typeof body.active !== "boolean") throw new HttpError(400, "active must be a boolean");
      doc.active = body.active;
    }
  }
  doc.updatedAt = new Date().toISOString();
  return { status: 200, body: doc };
}

function handleDeleteResource(resource, id) {
  const items = resource === "characters" ? characters : questions;
  const index = items.findIndex((item) => item._id === id);
  if (index === -1) throw new HttpError(404, "Not found");
  items.splice(index, 1);
  return { status: 204, body: undefined };
}

// ---------------------------------------------------------------------------
// Game handlers
// ---------------------------------------------------------------------------

function getSession(id) {
  const session = sessions.get(id);
  if (!session) throw new HttpError(404, "Game session not found");
  return session;
}

function handleCreateGame() {
  const first = activeQuestions()[0];
  const id = newId();
  const session = {
    id,
    history: [],
    asked: first ? [first._id] : [],
    rejectedIds: [],
    lastGuessId: null,
    currentQuestionId: first?._id ?? null,
  };
  sessions.set(id, session);
  return {
    status: 201,
    body: first
      ? { ...questionResponse(session, first), questionCount: 1 }
      : { sessionId: id, done: true, status: "done", questionCount: 0 },
  };
}

function handleSubmitAnswer(id, body) {
  const session = getSession(id);
  const questionId = typeof body.questionId === "string" ? body.questionId.trim() : "";
  const value = Number(body.value);
  if (!questionId || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new HttpError(400, "questionId and value (0..1) are required");
  }

  session.history.push({ questionId, value });
  session.currentQuestionId = questionId;
  if (!session.asked.includes(questionId)) session.asked.push(questionId);

  const allAsked = activeQuestions().every((q) => session.asked.includes(q._id));
  const shouldGuess =
    session.rejectedIds.length > 0 ||
    session.history.length >= QUESTIONS_BEFORE_GUESS ||
    allAsked;

  if (shouldGuess) {
    const best = pickBestGuess(session);
    if (best) return { status: 200, body: guessPayload(best, session) };
  }

  const next = nextUnaskedQuestion(session);
  if (next) {
    session.currentQuestionId = next._id;
    session.asked.push(next._id);
    return { status: 200, body: questionResponse(session, next) };
  }

  const fallback = pickBestGuess(session);
  return { status: 200, body: guessPayload(fallback, session) };
}

function handleUndoAnswer(id) {
  const session = getSession(id);
  if (session.history.length === 0) throw new HttpError(400, "Nothing to undo");
  const popped = session.history.pop();
  if (!session.history.some((h) => h.questionId === popped.questionId)) {
    const index = session.asked.lastIndexOf(popped.questionId);
    if (index !== -1) session.asked.splice(index, 1);
  }
  session.currentQuestionId = popped.questionId;
  const question = questionPayload(popped.questionId) || {
    _id: popped.questionId,
    id: popped.questionId,
    text: "Is your character fictional?",
  };
  return {
    status: 200,
    body: {
      sessionId: session.id,
      question,
      questionCount: session.history.length + 1,
      done: false,
      status: "question",
    },
  };
}

function handleSubmitResult(id, body) {
  const session = getSession(id);
  if (body.correct === true || body.action === "confirm") {
    const character = characters.find((c) => c._id === body.characterId);
    if (character) {
      character.timesPlayed = (character.timesPlayed || 0) + 1;
      character.updatedAt = new Date().toISOString();
    }
    return {
      status: 200,
      body: {
        sessionId: session.id,
        status: "finished",
        done: true,
        questionCount: session.history.length,
      },
    };
  }

  const rejectedId = body.characterId || session.lastGuessId;
  if (rejectedId && !session.rejectedIds.includes(rejectedId)) {
    session.rejectedIds.push(rejectedId);
  }
  if (session.rejectedIds.length < 2) {
    const next = nextUnaskedQuestion(session);
    if (next) {
      session.currentQuestionId = next._id;
      session.asked.push(next._id);
      return { status: 200, body: questionResponse(session, next) };
    }
  }
  return {
    status: 200,
    body: {
      sessionId: session.id,
      done: true,
      status: "done",
      questionCount: session.history.length,
    },
  };
}

function handleLearn(id, body) {
  const name = requireNonEmptyString(body.name, "Character name is required");
  const now = new Date().toISOString();
  const created = {
    _id: newId(),
    name,
    question: typeof body.question === "string" ? body.question.trim() : "",
    answer: typeof body.answer === "number" && Number.isFinite(body.answer) ? body.answer : 0.5,
    history: Array.isArray(body.history)
      ? body.history
          .filter((item) => item && item.questionId)
          .map((item) => ({
            questionId: String(item.questionId),
            value: Number.isFinite(Number(item.value)) ? Number(item.value) : 0,
          }))
      : [],
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };
  submissions.push(created);
  return { status: 201, body: { submission: created } };
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

async function route(req, url) {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const parts = path.split("/").filter(Boolean);
  const method = req.method || "GET";

  // Admin auth endpoints
  if (parts[0] === "api" && parts[1] === "admin") {
    if (parts.length === 3 && parts[2] === "login" && method === "POST") {
      return handleAdminLogin(await readJsonBody(req));
    }

    requireAdmin(req);
    const resource = parts[2];

    if (parts.length === 3 && resource === "stats" && method === "GET") {
      return handleAdminStats();
    }
    if (parts.length === 3 && resource === "submissions" && method === "GET") {
      return handleListSubmissions();
    }
    if (parts.length === 4 && resource === "submissions" && method === "PATCH") {
      return handleReviewSubmission(parts[3], await readJsonBody(req));
    }
    if ((resource === "characters" || resource === "questions") && parts.length === 3) {
      if (method === "GET") return handleListResource(resource, url);
      if (method === "POST") return handleCreateResource(resource, await readJsonBody(req));
    }
    if ((resource === "characters" || resource === "questions") && parts.length === 4) {
      if (method === "PATCH") return handleUpdateResource(resource, parts[3], await readJsonBody(req));
      if (method === "DELETE") return handleDeleteResource(resource, parts[3]);
    }
    throw new HttpError(404, "Not found");
  }

  // Player game endpoints
  if (parts[0] === "api" && parts[1] === "games") {
    if (parts.length === 2 && method === "POST") {
      return handleCreateGame();
    }
    if (parts.length === 4 && method === "POST" && parts[3] === "answers") {
      return handleSubmitAnswer(parts[2], await readJsonBody(req));
    }
    if (parts.length === 5 && method === "DELETE" && parts[3] === "answers" && parts[4] === "last") {
      return handleUndoAnswer(parts[2]);
    }
    if (parts.length === 4 && method === "POST" && parts[3] === "result") {
      return handleSubmitResult(parts[2], await readJsonBody(req));
    }
    if (parts.length === 4 && method === "POST" && parts[3] === "learn") {
      return handleLearn(parts[2], await readJsonBody(req));
    }
    throw new HttpError(404, "Not found");
  }

  throw new HttpError(404, "Not found");
}

const server = http.createServer(async (req, res) => {
  const startedAt = Date.now();
  if (req.method === "OPTIONS") {
    send(res, 204, undefined, req, startedAt);
    return;
  }
  try {
    if (DELAY_MS > 0) await sleep(DELAY_MS);
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const { status, body } = await route(req, url);
    send(res, status, body, req, startedAt);
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof HttpError ? error.message : "Internal mock server error";
    if (!(error instanceof HttpError)) console.error(error);
    send(res, status, { error: message }, req, startedAt);
  }
});

function shutdown() {
  console.log("\nShutting down MindSpark mock API server...");
  server.close(() => {
    console.log("Mock API server stopped");
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 1000).unref();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

server.listen(PORT, () => {
  console.log("");
  console.log(`MindSpark MOCK API server running at http://localhost:${PORT}`);
  console.log("- In-memory fake data (resets on restart). Real backend/MongoDB NOT used.");
  console.log("- Frontend: cd frontend && pnpm dev  (already proxies /api to localhost:8000)");
  console.log("- Admin login: any non-empty email & password (e.g. admin@example.com / password123)");
  console.log('  Tip: password "wrong" tests 401 errors; token starting with "expired" tests session expiry.');
  console.log(
    `- Latency: MOCK_DELAY_MS=${DELAY_MS}ms (set MOCK_DELAY_MS=0 for instant) | Port: MOCK_PORT=${PORT}`,
  );
  console.log(`- Guess after: MOCK_QUESTIONS_BEFORE_GUESS=${QUESTIONS_BEFORE_GUESS} answers`);
  console.log("");
});
