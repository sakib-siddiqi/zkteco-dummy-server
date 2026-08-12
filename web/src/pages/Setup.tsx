import { FormEvent, useState } from "react";
import { api } from "../api";
import { Button } from "../components/Button";
import { Field, Input } from "../components/Field";
import { Alert } from "../components/Alert";

export default function SetupPage({
  onDone,
}: {
  onDone: (u: { id: number; username: string }) => void;
}) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 4) {
      setError("Password must be at least 4 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ user: { id: number; username: string } }>(
        "/api/setup",
        {
          method: "POST",
          body: JSON.stringify({ username, password }),
        }
      );
      onDone(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-split">
      <div className="auth-brand">
        <div>
          <h1>
            ZKTeco <span>Mock</span>
          </h1>
          <p>
            Dual-mode attendance mock — ADMS Push and Pull SDK in one zero-config
            console.
          </p>
        </div>
        <div className="auth-meta">first run · create admin</div>
      </div>
      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <h2>Initial setup</h2>
          <p className="lead">
            Create the admin account. SQLite is created automatically — no database
            setup needed.
          </p>
          <Field label="Admin username">
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={4}
            />
          </Field>
          <Field label="Confirm password">
            <Input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </Field>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" block disabled={busy}>
            {busy ? "Creating…" : "Create admin & continue"}
          </Button>
        </form>
      </div>
    </div>
  );
}
