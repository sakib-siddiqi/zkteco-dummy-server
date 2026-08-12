import { FormEvent, useState } from "react";
import { api } from "../api";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { Field, Input } from "../components/Field";
import { Card } from "../components/Card";
import { Alert } from "../components/Alert";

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
    <div className="page-enter">
      <PageHeader
        title="Account"
        description="Update the admin password for this console."
      />
      <Card padded style={{ maxWidth: 420 }}>
        <form onSubmit={submit}>
          <Field label="Current password">
            <Input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </Field>
          <Field label="New password">
            <Input
              type="password"
              required
              minLength={4}
              value={newPassword}
              onChange={(e) => setNew(e.target.value)}
            />
          </Field>
          {error && <Alert>{error}</Alert>}
          {msg && <Alert tone="ok">{msg}</Alert>}
          <Button type="submit">Change password</Button>
        </form>
      </Card>
    </div>
  );
}
