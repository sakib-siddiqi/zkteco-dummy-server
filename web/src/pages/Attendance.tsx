import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { Input, Select } from "../components/Field";
import { Badge } from "../components/Badge";
import { DataTable, EmptyState } from "../components/DataTable";
import { Alert } from "../components/Alert";

type Row = {
  id: number;
  pin: string;
  punched_at: string;
  status: number;
  verify_mode: number;
  workcode: number;
  device_sn: string;
  source: string;
};

type VerifyMode = { id: number; name: string };
type PunchStatus = { id: number; name: string };

export default function Attendance() {
  const [items, setItems] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [pin, setPin] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [verifyMode, setVerifyMode] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [modes, setModes] = useState<VerifyMode[]>([]);
  const [statuses, setStatuses] = useState<PunchStatus[]>([]);

  async function load() {
    const qs = new URLSearchParams();
    if (pin) qs.set("pin", pin);
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    if (verifyMode) qs.set("verify_mode", verifyMode);
    if (status) qs.set("status", status);
    const res = await api<{ items: Row[]; total: number }>(
      `/api/attendance?${qs}`
    );
    setItems(res.items);
    setTotal(res.total);
  }

  useEffect(() => {
    api<{ verify_modes: VerifyMode[]; punch_statuses: PunchStatus[] }>(
      "/api/attendance/meta"
    )
      .then((meta) => {
        setModes(meta.verify_modes);
        setStatuses(meta.punch_statuses);
      })
      .catch(() => {});
    load().catch((e) => setError(e.message));
  }, []);

  function modeName(id: number) {
    return modes.find((m) => m.id === id)?.name ?? String(id);
  }

  function statusName(id: number) {
    return statuses.find((s) => s.id === id)?.name ?? String(id);
  }

  async function clearAll() {
    if (!confirm("Clear all attendance logs?")) return;
    await api("/api/attendance", { method: "DELETE" });
    await load();
  }

  return (
    <div className="page-enter">
      <PageHeader
        title={`Attendance (${total})`}
        description="Punches from ADMS, Pull, and employee submissions."
        actions={
          <>
            <Input
              style={{ width: 100 }}
              placeholder="PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
            <Input
              type="date"
              style={{ width: 150 }}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <Input
              type="date"
              style={{ width: 150 }}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
            <Select
              style={{ width: 170 }}
              value={verifyMode}
              onChange={(e) => setVerifyMode(e.target.value)}
            >
              <option value="">All types</option>
              {modes.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
            <Select
              style={{ width: 140 }}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All status</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Button variant="secondary" onClick={() => load()}>
              Filter
            </Button>
            <Link to="/attendance/submit" className="btn btn-primary">
              Submit punch
            </Link>
            <Button variant="danger" onClick={clearAll}>
              Clear all
            </Button>
          </>
        }
      />
      {error && <Alert>{error}</Alert>}
      <DataTable
        empty={
          items.length === 0 ? (
            <EmptyState
              title="No logs"
              description="Submit a punch or wait for ADMS/Pull."
            />
          ) : null
        }
      >
        <thead>
          <tr>
            <th>PIN</th>
            <th>Time</th>
            <th>Status</th>
            <th>Type</th>
            <th>Device</th>
            <th>Source</th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id}>
              <td className="mono">{r.pin}</td>
              <td className="mono">{r.punched_at}</td>
              <td>{statusName(r.status)}</td>
              <td>
                <Badge tone="ok">{modeName(r.verify_mode)}</Badge>
              </td>
              <td className="mono">{r.device_sn}</td>
              <td>
                <Badge tone="accent">{r.source}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}
