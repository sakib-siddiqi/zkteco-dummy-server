import { FormEvent, useState } from "react";
import { api } from "../api";
import { Button } from "../components/Button";
import { Field, Input } from "../components/Field";
import { Alert } from "../components/Alert";

export default function LoginPage({
  onDone,
}: {
  onDone: (u: { id: number; username: string }) => void;
}) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api<{ user: { id: number; username: string } }>(
        "/api/login",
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
          <p>Manage employees, attendance, and device protocols from one place.</p>
        </div>
        <div className="auth-meta">ADMS · Pull :4370 · SQLite</div>
      </div>
      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <h2>Sign in</h2>
          <p className="lead">Enter your admin credentials to open the console.</p>
          <Field label="Username">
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
            />
          </Field>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" block disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </div>
    </div>
  );
}
