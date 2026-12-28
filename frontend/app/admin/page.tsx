"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/Button";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { useToast } from "@/components/Toast";
import {
  createCharacter,
  createQuestion,
  deleteCharacter,
  deleteQuestion,
  getAdminStats,
  listCharacters,
  listQuestions,
  listSubmissions,
  reviewSubmission,
  updateCharacter,
  updateQuestion,
} from "@/lib/api/admin";
import { clearAdminToken, getAdminToken } from "@/lib/api/adminAuth";
import { ApiError, getApiErrorMessage } from "@/lib/api/client";
import type { AdminStats, Character, Question, Submission } from "@/lib/api/types";

type AdminView = "pending" | "characters" | "questions";

const EMPTY_STATS: AdminStats = { characters: 0, questions: 0, pending: 0 };

function statCardStyle(active: boolean): React.CSSProperties {
  return {
    display: "block",
    width: "100%",
    textAlign: "left",
    padding: 20,
    borderRadius: 16,
    border: active ? "2px solid var(--primary)" : "1px solid var(--border)",
    background: active
      ? "color-mix(in srgb, var(--primary) 10%, var(--surface))"
      : "var(--surface)",
    color: "var(--text)",
    cursor: "pointer",
    transition: "border-color 200ms ease-out, background-color 200ms ease-out",
  };
}

function Thumbnail({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const show = Boolean(src) && !failed;
  return (
    <div
      style={{
        width: 44,
        height: 44,
        borderRadius: 10,
        border: "1px solid var(--border)",
        background: "var(--surface-2)",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      {show ? (
        // eslint-disable-next-line @next/next/no-img-element -- external character image URLs come from backend data.
        <img
          src={src}
          alt={alt}
          width={44}
          height={44}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
          onError={() => setFailed(true)}
        />
      ) : (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true" style={{ color: "var(--muted)" }}>
          <circle cx="12" cy="9" r="3.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M5 20c1.2-3.5 3.8-5.5 7-5.5s5.8 2 7 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [view, setView] = useState<AdminView>("pending");
  const [stats, setStats] = useState<AdminStats>(EMPTY_STATS);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [loadingCharacters, setLoadingCharacters] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());
  const [characterPage, setCharacterPage] = useState(1);
  const [questionPage, setQuestionPage] = useState(1);

  // Character form
  const [charFormOpen, setCharFormOpen] = useState(false);
  const [editingCharacterId, setEditingCharacterId] = useState<string | null>(null);
  const [charName, setCharName] = useState("");
  const [charImageUrl, setCharImageUrl] = useState("");
  const [savingCharacter, setSavingCharacter] = useState(false);

  // Question form
  const [questionFormOpen, setQuestionFormOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [questionText, setQuestionText] = useState("");
  const [questionActive, setQuestionActive] = useState(true);
  const [savingQuestion, setSavingQuestion] = useState(false);

  const handleAuthFailure = useCallback(() => {
    clearAdminToken();
    showToast({ type: "error", message: "Session expired — please sign in again." });
    router.replace("/admin/login");
  }, [router, showToast]);

  const runAdmin = useCallback(
    async <T,>(fn: (token: string) => Promise<T>): Promise<T | null> => {
      const token = getAdminToken();
      if (!token) {
        handleAuthFailure();
        return null;
      }
      try {
        return await fn(token);
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          handleAuthFailure();
          return null;
        }
        showToast({
          type: "error",
          message: getApiErrorMessage(error, "Something went wrong. Please try again."),
        });
        return null;
      }
    },
    [handleAuthFailure, showToast],
  );

  const loadStats = useCallback(async () => {
    const data = await runAdmin((token) => getAdminStats(token));
    if (data) setStats(data);
  }, [runAdmin]);

  const loadSubmissions = useCallback(async () => {
    const data = await runAdmin((token) => listSubmissions(token));
    if (data) setSubmissions(data);
    setLoadingSubmissions(false);
  }, [runAdmin]);

  const loadCharacters = useCallback(async (page: number) => {
    const data = await runAdmin((token) => listCharacters(token, page));
    if (data) setCharacters(data);
    setLoadingCharacters(false);
  }, [runAdmin]);

  const loadQuestions = useCallback(async (page: number) => {
    const data = await runAdmin((token) => listQuestions(token, page));
    if (data) setQuestions(data);
    setLoadingQuestions(false);
  }, [runAdmin]);

  const switchView = useCallback((next: AdminView) => {
    setView(next);
    if (next === "characters") setLoadingCharacters(true);
    if (next === "questions") setLoadingQuestions(true);
  }, []);

  useEffect(() => {
    if (!getAdminToken()) {
      router.replace("/admin/login");
      return;
    }
    queueMicrotask(() => {
      void loadStats();
      void loadSubmissions();
    });
  }, [router, loadStats, loadSubmissions]);

  useEffect(() => {
    if (view !== "characters") return;
    const page = characterPage;
    queueMicrotask(() => {
      void loadCharacters(page);
    });
  }, [view, characterPage, loadCharacters]);

  useEffect(() => {
    if (view !== "questions") return;
    const page = questionPage;
    queueMicrotask(() => {
      void loadQuestions(page);
    });
  }, [view, questionPage, loadQuestions]);

  function handleSignOut() {
    clearAdminToken();
    router.replace("/admin/login");
  }

  async function handleReview(submission: Submission, action: "approve" | "reject") {
    setSavingIds((prev) => new Set(prev).add(submission._id));
    const result = await runAdmin((token) => reviewSubmission(token, submission._id, action));
    setSavingIds((prev) => {
      const next = new Set(prev);
      next.delete(submission._id);
      return next;
    });
    if (result) {
      setSubmissions((prev) => prev.filter((item) => item._id !== submission._id));
      showToast({
        type: "success",
        message: action === "approve" ? "Submission approved." : "Submission rejected.",
      });
      void loadStats();
    }
  }

  function resetCharacterForm() {
    setCharFormOpen(false);
    setEditingCharacterId(null);
    setCharName("");
    setCharImageUrl("");
  }

  function openCharacterForm(item?: Character) {
    if (item) {
      setEditingCharacterId(item._id);
      setCharName(item.name);
      setCharImageUrl(item.imageUrl ?? "");
    } else {
      resetCharacterForm();
    }
    setCharFormOpen(true);
  }

  async function handleCharacterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = charName.trim();
    if (!trimmed) {
      showToast({ type: "error", message: "Please enter a character name." });
      return;
    }
    setSavingCharacter(true);
    const payload = {
      name: trimmed,
      imageUrl: charImageUrl.trim() || undefined,
    };
    const result = await runAdmin((token) =>
      editingCharacterId
        ? updateCharacter(token, editingCharacterId, payload)
        : createCharacter(token, payload),
    );
    setSavingCharacter(false);
    if (result) {
      showToast({
        type: "success",
        message: editingCharacterId ? "Character updated." : "Character created.",
      });
      resetCharacterForm();
      void loadCharacters(characterPage);
      void loadStats();
    }
  }

  async function handleDeleteCharacter(item: Character) {
    if (!window.confirm(`Delete “${item.name}”? This cannot be undone.`)) return;
    setSavingIds((prev) => new Set(prev).add(item._id));
    const result = await runAdmin((token) => deleteCharacter(token, item._id));
    setSavingIds((prev) => {
      const next = new Set(prev);
      next.delete(item._id);
      return next;
    });
    if (result !== null) {
      showToast({ type: "success", message: "Character deleted." });
      void loadCharacters(characterPage);
      void loadStats();
    }
  }

  function resetQuestionForm() {
    setQuestionFormOpen(false);
    setEditingQuestionId(null);
    setQuestionText("");
    setQuestionActive(true);
  }

  function openQuestionForm(item?: Question) {
    if (item) {
      setEditingQuestionId(item._id);
      setQuestionText(item.text);
      setQuestionActive(item.active);
    } else {
      resetQuestionForm();
    }
    setQuestionFormOpen(true);
  }

  async function handleQuestionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = questionText.trim();
    if (!trimmed) {
      showToast({ type: "error", message: "Please enter question text." });
      return;
    }
    setSavingQuestion(true);
    const result = await runAdmin((token) =>
      editingQuestionId
        ? updateQuestion(token, editingQuestionId, { text: trimmed, active: questionActive })
        : createQuestion(token, { text: trimmed, active: questionActive }),
    );
    setSavingQuestion(false);
    if (result) {
      showToast({
        type: "success",
        message: editingQuestionId ? "Question updated." : "Question created.",
      });
      resetQuestionForm();
      void loadQuestions(questionPage);
      void loadStats();
    }
  }

  async function handleToggleQuestion(item: Question) {
    setSavingIds((prev) => new Set(prev).add(item._id));
    const result = await runAdmin((token) =>
      updateQuestion(token, item._id, { active: !item.active }),
    );
    setSavingIds((prev) => {
      const next = new Set(prev);
      next.delete(item._id);
      return next;
    });
    if (result) {
      setQuestions((prev) => prev.map((q) => (q._id === item._id ? result : q)));
    }
  }

  async function handleDeleteQuestion(item: Question) {
    if (!window.confirm(`Delete this question? This cannot be undone.`)) return;
    setSavingIds((prev) => new Set(prev).add(item._id));
    const result = await runAdmin((token) => deleteQuestion(token, item._id));
    setSavingIds((prev) => {
      const next = new Set(prev);
      next.delete(item._id);
      return next;
    });
    if (result !== null) {
      showToast({ type: "success", message: "Question deleted." });
      void loadQuestions(questionPage);
      void loadStats();
    }
  }

  const submissionColumns: DataTableColumn<Submission>[] = [
    {
      key: "name",
      header: "Character",
      render: (row) => <span style={{ fontWeight: 500 }}>{row.name}</span>,
    },
    {
      key: "question",
      header: "Question",
      render: (row) => <span className="muted">{row.question || "—"}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: () => <span className="badge badge-pending">Pending</span>,
    },
    {
      key: "action",
      header: "Action",
      render: (row) => {
        const busy = savingIds.has(row._id);
        return (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="success" size="sm" onClick={() => void handleReview(row, "approve")} disabled={busy}>
              Approve
            </Button>
            <Button variant="danger" size="sm" onClick={() => void handleReview(row, "reject")} disabled={busy}>
              Reject
            </Button>
          </div>
        );
      },
    },
  ];

  const characterColumns: DataTableColumn<Character>[] = [
    {
      key: "image",
      header: "Image",
      render: (row) => <Thumbnail src={row.imageUrl} alt={`${row.name} thumbnail`} />,
    },
    {
      key: "name",
      header: "Character",
      render: (row) => <span style={{ fontWeight: 500 }}>{row.name}</span>,
    },
    {
      key: "timesPlayed",
      header: "Times played",
      render: (row) => <span style={{ fontVariantNumeric: "tabular-nums" }}>{row.timesPlayed ?? 0}</span>,
    },
    {
      key: "action",
      header: "Action",
      render: (row) => {
        const busy = savingIds.has(row._id);
        return (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="outline" size="sm" onClick={() => openCharacterForm(row)} disabled={busy}>
              Edit
            </Button>
            <Button variant="danger" size="sm" onClick={() => void handleDeleteCharacter(row)} disabled={busy}>
              Delete
            </Button>
          </div>
        );
      },
    },
  ];

  const questionColumns: DataTableColumn<Question>[] = [
    {
      key: "text",
      header: "Question",
      render: (row) => <span style={{ fontWeight: 500 }}>{row.text}</span>,
    },
    {
      key: "active",
      header: "Status",
      render: (row) => (
        <button
          type="button"
          className="badge"
          style={{ cursor: savingIds.has(row._id) ? "not-allowed" : "pointer" }}
          onClick={() => void handleToggleQuestion(row)}
          disabled={savingIds.has(row._id)}
          aria-label={`${row.active ? "Deactivate" : "Activate"} question: ${row.text}`}
        >
          {row.active ? "Active" : "Inactive"}
        </button>
      ),
    },
    {
      key: "action",
      header: "Action",
      render: (row) => {
        const busy = savingIds.has(row._id);
        return (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="outline" size="sm" onClick={() => openQuestionForm(row)} disabled={busy}>
              Edit
            </Button>
            <Button variant="danger" size="sm" onClick={() => void handleDeleteQuestion(row)} disabled={busy}>
              Delete
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="page-shell">
      <Navbar
        rightSlot={
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            Sign out
          </Button>
        }
      />
      <main className="content-wrap-wide" style={{ paddingTop: 24, paddingBottom: 48, flex: 1 }}>
        <h1 className="h1-title" style={{ margin: "0 0 24px" }}>
          Admin dashboard
        </h1>

        <div
          style={{
            display: "grid",
            gap: 16,
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            marginBottom: 32,
          }}
          role="tablist"
          aria-label="Admin sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === "characters"}
            style={statCardStyle(view === "characters")}
            onClick={() => switchView("characters")}
          >
            <span className="caption-text muted">Characters</span>
            <span className="display-title" style={{ display: "block", marginTop: 8, fontVariantNumeric: "tabular-nums" }}>
              {stats.characters}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "questions"}
            style={statCardStyle(view === "questions")}
            onClick={() => switchView("questions")}
          >
            <span className="caption-text muted">Questions</span>
            <span className="display-title" style={{ display: "block", marginTop: 8, fontVariantNumeric: "tabular-nums" }}>
              {stats.questions}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "pending"}
            style={statCardStyle(view === "pending")}
            onClick={() => switchView("pending")}
          >
            <span className="caption-text muted">Pending reviews</span>
            <span className="display-title" style={{ display: "block", marginTop: 8, fontVariantNumeric: "tabular-nums" }}>
              {stats.pending}
            </span>
          </button>
        </div>

        {view === "pending" && (
          <section className="surface-card" style={{ padding: 24 }} aria-label="Pending submissions">
            <h2 className="question-text" style={{ margin: "0 0 16px", fontSize: "1.25rem", lineHeight: "1.75rem" }}>
              Pending submissions
            </h2>
            <DataTable
              columns={submissionColumns}
              rows={submissions}
              rowKey={(row) => row._id}
              loading={loadingSubmissions}
              emptyMessage="No pending submissions"
              ariaLabel="Pending submissions"
            />
          </section>
        )}

        {view === "characters" && (
          <section className="surface-card" style={{ padding: 24 }} aria-label="Characters">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
              <h2 className="question-text" style={{ margin: 0, fontSize: "1.25rem", lineHeight: "1.75rem" }}>
                Characters
              </h2>
              <Button variant="primary" size="sm" onClick={() => (charFormOpen ? resetCharacterForm() : openCharacterForm())}>
                {charFormOpen ? "Cancel" : "Add character"}
              </Button>
            </div>

            {charFormOpen && (
              <form onSubmit={handleCharacterSubmit} noValidate style={{ display: "grid", gap: 16, padding: 20, borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface-2)", marginBottom: 20 }}>
                <div>
                  <label className="field-label" htmlFor="character-form-name">Name</label>
                  <input
                    id="character-form-name"
                    name="name"
                    className="input-field"
                    value={charName}
                    onChange={(e) => setCharName(e.target.value)}
                    placeholder="Character name"
                    required
                    disabled={savingCharacter}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="character-form-image">Image URL (optional)</label>
                  <input
                    id="character-form-image"
                    name="imageUrl"
                    type="url"
                    className="input-field"
                    value={charImageUrl}
                    onChange={(e) => setCharImageUrl(e.target.value)}
                    placeholder="https://example.com/character.jpg"
                    disabled={savingCharacter}
                  />
                </div>
                <div>
                  <Button type="submit" variant="primary" size="sm" loading={savingCharacter}>
                    {editingCharacterId ? "Save changes" : "Create character"}
                  </Button>
                </div>
              </form>
            )}

            <DataTable
              columns={characterColumns}
              rows={characters}
              rowKey={(row) => row._id}
              loading={loadingCharacters}
              emptyMessage="No characters yet"
              ariaLabel="Characters"
            />

            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 20 }}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLoadingCharacters(true);
                  setCharacterPage((p) => Math.max(1, p - 1));
                }}
                disabled={characterPage <= 1 || loadingCharacters}
              >
                Prev
              </Button>
              <span className="caption-text muted" style={{ alignSelf: "center" }}>
                Page {characterPage}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLoadingCharacters(true);
                  setCharacterPage((p) => p + 1);
                }}
                disabled={characters.length < 20 || loadingCharacters}
              >
                Next
              </Button>
            </div>
          </section>
        )}

        {view === "questions" && (
          <section className="surface-card" style={{ padding: 24 }} aria-label="Questions">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
              <h2 className="question-text" style={{ margin: 0, fontSize: "1.25rem", lineHeight: "1.75rem" }}>
                Questions
              </h2>
              <Button variant="primary" size="sm" onClick={() => (questionFormOpen ? resetQuestionForm() : openQuestionForm())}>
                {questionFormOpen ? "Cancel" : "Add question"}
              </Button>
            </div>

            {questionFormOpen && (
              <form onSubmit={handleQuestionSubmit} noValidate style={{ display: "grid", gap: 16, padding: 20, borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface-2)", marginBottom: 20 }}>
                <div>
                  <label className="field-label" htmlFor="question-form-text">Question text</label>
                  <input
                    id="question-form-text"
                    name="text"
                    className="input-field"
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="Is your character a real person?"
                    required
                    disabled={savingQuestion}
                  />
                </div>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 10, minHeight: 44 }}>
                  <input
                    type="checkbox"
                    checked={questionActive}
                    onChange={(e) => setQuestionActive(e.target.checked)}
                    style={{ width: 18, height: 18, accentColor: "var(--primary)" }}
                    disabled={savingQuestion}
                  />
                  <span>Active</span>
                </label>
                <div>
                  <Button type="submit" variant="primary" size="sm" loading={savingQuestion}>
                    {editingQuestionId ? "Save changes" : "Create question"}
                  </Button>
                </div>
              </form>
            )}

            <DataTable
              columns={questionColumns}
              rows={questions}
              rowKey={(row) => row._id}
              loading={loadingQuestions}
              emptyMessage="No questions yet"
              ariaLabel="Questions"
            />

            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 20 }}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLoadingQuestions(true);
                  setQuestionPage((p) => Math.max(1, p - 1));
                }}
                disabled={questionPage <= 1 || loadingQuestions}
              >
                Prev
              </Button>
              <span className="caption-text muted" style={{ alignSelf: "center" }}>
                Page {questionPage}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLoadingQuestions(true);
                  setQuestionPage((p) => p + 1);
                }}
                disabled={questions.length < 20 || loadingQuestions}
              >
                Next
              </Button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
