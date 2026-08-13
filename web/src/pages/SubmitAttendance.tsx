import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { Field, Input } from "../components/Field";
import { Badge } from "../components/Badge";
import { Card } from "../components/Card";
import { Alert } from "../components/Alert";
import { EmptyState } from "../components/DataTable";

type Emp = {
  id: number;
  pin: string;
  name: string;
  card: string;
  active: number;
};

type VerifyMode = {
  id: number;
  name: string;
  group: "biometric" | "credential" | "other" | "combo";
};

type PunchStatus = { id: number; name: string };

type PunchRow = {
  id: number;
  pin: string;
  punched_at: string;
  status: number;
  verify_mode: number;
  source: string;
};

const GROUP_LABEL: Record<VerifyMode["group"], string> = {
  biometric: "Biometric",
  credential: "Credential",
  other: "Other",
  combo: "Combinations",
};

export default function SubmitAttendance() {
  const [params] = useSearchParams();
  const [employees, setEmployees] = useState<Emp[]>([]);
  const [modes, setModes] = useState<VerifyMode[]>([]);
  const [statuses, setStatuses] = useState<PunchStatus[]>([]);
  const [q, setQ] = useState("");
  const [pin, setPin] = useState(params.get("pin") || "");
  const [verifyMode, setVerifyMode] = useState(1);
  const [status, setStatus] = useState(0);
  const [useNow, setUseNow] = useState(true);
  const [punchedAt, setPunchedAt] = useState("");
  const [workcode, setWorkcode] = useState(0);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<PunchRow[]>([]);

  const selected = employees.find((e) => e.pin === pin) ?? null;

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return employees;
    return employees.filter(
      (e) =>
        e.pin.toLowerCase().includes(s) ||
        e.name.toLowerCase().includes(s) ||
        e.card.toLowerCase().includes(s)
    );
  }, [employees, q]);

  const grouped = useMemo(() => {
    const order: VerifyMode["group"][] = [
      "biometric",
      "credential",
      "other",
      "combo",
    ];
    return order
      .map((group) => ({
        group,
        items: modes.filter((m) => m.group === group),
      }))
      .filter((g) => g.items.length);
  }, [modes]);

  async function loadMeta() {
    const [empRes, meta] = await Promise.all([
      api<{ items: Emp[] }>("/api/employees"),
      api<{ verify_modes: VerifyMode[]; punch_statuses: PunchStatus[] }>(
        "/api/attendance/meta"
      ),
    ]);
    setEmployees(empRes.items);
    setModes(meta.verify_modes);
    setStatuses(meta.punch_statuses);
    const preset = params.get("pin");
    if (preset && empRes.items.some((e) => e.pin === preset)) {
      setPin(preset);
    } else if (!pin && empRes.items.length) {
      setPin(empRes.items[0].pin);
    }
  }

  async function loadRecent(employeePin: string) {
    if (!employeePin) {
      setRecent([]);
      return;
    }
    const res = await api<{ items: PunchRow[] }>(
      `/api/attendance?pin=${encodeURIComponent(employeePin)}&limit=8`
    );
    setRecent(res.items);
  }

  useEffect(() => {
    loadMeta().catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    loadRecent(pin).catch(() => setRecent([]));
  }, [pin]);

  function modeName(id: number) {
    return modes.find((m) => m.id === id)?.name ?? String(id);
  }

  function statusName(id: number) {
    return statuses.find((s) => s.id === id)?.name ?? String(id);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    if (!pin) {
      setError("Select an employee first.");
      return;
    }
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        pin,
        verify_mode: verifyMode,
        status,
        workcode,
      };
      if (!useNow && punchedAt) {
        const ts = punchedAt.replace("T", " ");
        body.punched_at = ts.length === 16 ? `${ts}:00` : ts.slice(0, 19);
      }
      const row = await api<PunchRow>("/api/attendance", {
        method: "POST",
        body: JSON.stringify(body),
      });
      setOk(
        `${selected?.name || "PIN " + pin} punched ${modeName(row.verify_mode)} · ${statusName(row.status)} at ${row.punched_at}`
      );
      await loadRecent(pin);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="Submit attendance"
        description="Record a punch for an employee using any ZKTeco verification type."
        actions={
          <Link to="/attendance" className="btn btn-secondary">
            View logs
          </Link>
        }
      />

      {error && <Alert>{error}</Alert>}
      {ok && <Alert tone="ok">{ok}</Alert>}

      {employees.length === 0 ? (
        <Card padded>
          <EmptyState
            title="No employees yet"
            description="Add an employee before submitting attendance."
          />
          <div style={{ textAlign: "center", marginTop: 8 }}>
            <Link to="/employees" className="btn btn-primary">
              Add employee
            </Link>
          </div>
        </Card>
      ) : (
        <div className="punch-layout">
          <Card>
            <div className="punch-panel-head">
              <div>
                <div className="punch-panel-title">Employee</div>
                <div className="muted" style={{ fontSize: "0.8rem" }}>
                  {employees.length} on file
                </div>
              </div>
            </div>
            <div style={{ padding: "0 12px 12px" }}>
              <Input
                placeholder="Search PIN, name, card…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="employee-pick-list">
              {filtered.length === 0 && (
                <div className="empty-state">No matches</div>
              )}
              {filtered.map((e) => (
                <button
                  type="button"
                  key={e.id}
                  className={`employee-pick${e.pin === pin ? " selected" : ""}`}
                  onClick={() => {
                    setPin(e.pin);
                    setOk("");
                    setError("");
                  }}
                >
                  <span>
                    <strong>{e.name || "Unnamed"}</strong>
                    <span className="muted mono" style={{ display: "block" }}>
                      PIN {e.pin}
                      {e.card ? ` · card ${e.card}` : ""}
                    </span>
                  </span>
                  <Badge tone={e.active ? "ok" : "off"}>
                    {e.active ? "active" : "inactive"}
                  </Badge>
                </button>
              ))}
            </div>
          </Card>

          <form onSubmit={submit}>
            <Card padded>
              <div className="punch-panel-title" style={{ marginBottom: 4 }}>
                {selected
                  ? `Punch for ${selected.name || "PIN " + selected.pin}`
                  : "Punch"}
              </div>
              <p className="muted" style={{ marginTop: 0, fontSize: "0.85rem" }}>
                Choose punch status and how the employee verified.
              </p>

              <Field label="Status">
                <div className="status-pills">
                  {statuses.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      className={`status-pill${status === s.id ? " selected" : ""}`}
                      onClick={() => setStatus(s.id)}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </Field>

              {grouped.map(({ group, items }) => (
                <Field key={group} label={GROUP_LABEL[group]}>
                  {group === "combo" ? (
                    <div className="combo-chips">
                      {items.map((m) => (
                        <button
                          type="button"
                          key={m.id}
                          className={`combo-chip${verifyMode === m.id ? " selected" : ""}`}
                          onClick={() => setVerifyMode(m.id)}
                        >
                          {m.name}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="verify-grid">
                      {items.map((m) => (
                        <button
                          type="button"
                          key={m.id}
                          className={`verify-tile${verifyMode === m.id ? " selected" : ""}`}
                          onClick={() => setVerifyMode(m.id)}
                        >
                          <span className="verify-tile-id mono">{m.id}</span>
                          <span className="verify-tile-name">{m.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </Field>
              ))}

              <div className="form-grid">
                <Field label="When">
                  <label className="check-inline">
                    <input
                      type="checkbox"
                      checked={useNow}
                      onChange={(e) => setUseNow(e.target.checked)}
                    />
                    Use current time
                  </label>
                  {!useNow && (
                    <Input
                      type="datetime-local"
                      step="1"
                      value={punchedAt}
                      onChange={(e) => setPunchedAt(e.target.value)}
                      required
                      style={{ marginTop: 8 }}
                    />
                  )}
                </Field>
                <Field label="Workcode">
                  <Input
                    type="number"
                    min={0}
                    value={workcode}
                    onChange={(e) => setWorkcode(Number(e.target.value))}
                  />
                </Field>
              </div>

              <Button type="submit" disabled={busy || !selected?.active}>
                {busy
                  ? "Submitting…"
                  : `Submit ${modeName(verifyMode)} ${statusName(status)}`}
              </Button>
              {selected && !selected.active && (
                <p className="muted" style={{ marginBottom: 0, marginTop: 8 }}>
                  This employee is inactive and cannot punch.
                </p>
              )}
            </Card>

            {selected && (
              <Card style={{ marginTop: 16 }}>
                <div className="punch-panel-head">
                  <div className="punch-panel-title">Recent punches</div>
                </div>
                {recent.length === 0 ? (
                  <div className="empty-state">No punches yet for this PIN.</div>
                ) : (
                  <ul className="recent-punches">
                    {recent.map((r) => (
                      <li key={r.id}>
                        <span className="mono">{r.punched_at}</span>
                        <Badge tone="accent">{modeName(r.verify_mode)}</Badge>
                        <span>{statusName(r.status)}</span>
                        <Badge>{r.source}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
