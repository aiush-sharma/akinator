import { apiFetch } from "./client";
import type {
  AdminStats,
  Character,
  LoginResponse,
  Question,
  Submission,
  SubmissionReviewResponse,
} from "./types";

export function adminLogin(input: { email: string; password: string }) {
  return apiFetch<LoginResponse>("/api/admin/login", {
    method: "POST",
    body: input,
  });
}

export function getAdminStats(token: string) {
  return apiFetch<AdminStats>("/api/admin/stats", { token });
}

export function listSubmissions(token: string) {
  return apiFetch<Submission[]>("/api/admin/submissions", { token });
}

export function reviewSubmission(
  token: string,
  id: string,
  action: "approve" | "reject",
) {
  return apiFetch<SubmissionReviewResponse>(`/api/admin/submissions/${id}`, {
    method: "PATCH",
    token,
    body: { action },
  });
}

export function listCharacters(token: string, page = 1) {
  return apiFetch<Character[]>(`/api/admin/characters?page=${page}`, { token });
}

export function createCharacter(
  token: string,
  input: { name: string; imageUrl?: string; answers?: Record<string, number> },
) {
  return apiFetch<Character>("/api/admin/characters", {
    method: "POST",
    token,
    body: input,
  });
}

export function updateCharacter(
  token: string,
  id: string,
  input: Partial<{ name: string; imageUrl?: string; answers: Record<string, number> }>,
) {
  return apiFetch<Character>(`/api/admin/characters/${id}`, {
    method: "PATCH",
    token,
    body: input,
  });
}

export async function deleteCharacter(token: string, id: string): Promise<void> {
  await apiFetch<undefined>(`/api/admin/characters/${id}`, {
    method: "DELETE",
    token,
  });
}

export function listQuestions(token: string, page = 1) {
  return apiFetch<Question[]>(`/api/admin/questions?page=${page}`, { token });
}

export function createQuestion(token: string, input: { text: string; active?: boolean }) {
  return apiFetch<Question>("/api/admin/questions", {
    method: "POST",
    token,
    body: { active: true, ...input },
  });
}

export function updateQuestion(
  token: string,
  id: string,
  input: Partial<{ text: string; active: boolean }>,
) {
  return apiFetch<Question>(`/api/admin/questions/${id}`, {
    method: "PATCH",
    token,
    body: input,
  });
}

export async function deleteQuestion(token: string, id: string): Promise<void> {
  await apiFetch<undefined>(`/api/admin/questions/${id}`, {
    method: "DELETE",
    token,
  });
}
