import { apiFetch } from "./client";

export function adminLogin(input) {
  return apiFetch("/api/admin/login", {
    method: "POST",
    body: input,
  });
}

export function getAdminStats(token) {
  return apiFetch("/api/admin/stats", { token });
}

export function listSubmissions(token) {
  return apiFetch("/api/admin/submissions", { token });
}

export function reviewSubmission(token, id, action) {
  return apiFetch(`/api/admin/submissions/${id}`, {
    method: "PATCH",
    token,
    body: { action },
  });
}

export function listCharacters(token, page = 1) {
  return apiFetch(`/api/admin/characters?page=${page}`, { token });
}

export function createCharacter(token, input) {
  return apiFetch("/api/admin/characters", {
    method: "POST",
    token,
    body: input,
  });
}

export function updateCharacter(token, id, input) {
  return apiFetch(`/api/admin/characters/${id}`, {
    method: "PATCH",
    token,
    body: input,
  });
}

export async function deleteCharacter(token, id) {
  await apiFetch(`/api/admin/characters/${id}`, {
    method: "DELETE",
    token,
  });
}

export function listQuestions(token, page = 1) {
  return apiFetch(`/api/admin/questions?page=${page}`, { token });
}

export function createQuestion(token, input) {
  return apiFetch("/api/admin/questions", {
    method: "POST",
    token,
    body: { active: true, ...input },
  });
}

export function updateQuestion(token, id, input) {
  return apiFetch(`/api/admin/questions/${id}`, {
    method: "PATCH",
    token,
    body: input,
  });
}

export async function deleteQuestion(token, id) {
  await apiFetch(`/api/admin/questions/${id}`, {
    method: "DELETE",
    token,
  });
}
