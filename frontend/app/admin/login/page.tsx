"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/Button";
import { useToast } from "@/components/Toast";
import { adminLogin } from "@/lib/api/admin";
import { getAdminToken, setAdminToken } from "@/lib/api/adminAuth";
import { getApiErrorMessage } from "@/lib/api/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (getAdminToken()) {
      router.replace("/admin");
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { token } = await adminLogin({ email: email.trim(), password });
      setAdminToken(token);
      showToast({ type: "success", message: "Signed in to MindSpark Admin." });
      router.replace("/admin");
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not sign in. Please try again.");
      setError(message);
      showToast({ type: "error", message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap" style={{ paddingTop: 48, paddingBottom: 48, flex: 1 }}>
        <section className="surface-card glass-strong" style={{ padding: 32, maxWidth: 440, marginInline: "auto" }}>
          <h1 className="h1-title" style={{ margin: "0 0 8px" }}>
            Admin login
          </h1>
          <p className="body-text muted" style={{ margin: "0 0 24px" }}>
            Sign in to manage characters, questions, and submissions.
          </p>

          {error && (
            <div className="error-banner" role="alert" style={{ marginBottom: 20 }}>
              <p style={{ margin: 0 }}>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate style={{ display: "grid", gap: 18 }}>
            <div>
              <label className="field-label" htmlFor="admin-email">
                Email
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                spellCheck={false}
                placeholder="admin@example.com"
                required
                disabled={loading}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="admin-password">
                Password
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                disabled={loading}
              />
            </div>
            <Button type="submit" variant="primary" fullWidth loading={loading}>
              Sign in
            </Button>
          </form>
        </section>
      </main>
    </div>
  );
}
