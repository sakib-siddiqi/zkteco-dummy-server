import { FormEvent, useState } from "react";
import { api } from "../api";

export default function Account() {
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    setError("");
    try {
      await api("/api/account/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setMsg("Password updated");
      setCurrent("");
      setNew("");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <>
      <div className="page-header">
        <h2>Account</h2>
      </div>
      <form className="panel" style={{ padding: "1rem", maxWidth: 420 }} onSubmit={submit}>
        <div className="field">
          <label>Current password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </div>
        <div className="field">
          <label>New password</label>
          <input
            type="password"
            required
            minLength={4}
            value={newPassword}
            onChange={(e) => setNew(e.target.value)}
          />
        </div>
        {error && <p className="error">{error}</p>}
        {msg && <p style={{ color: "var(--ok)" }}>{msg}</p>}
        <button type="submit">Change password</button>
      </form>
    </>
  );
}
