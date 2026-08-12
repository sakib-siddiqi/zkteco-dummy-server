import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { Field, Input } from "../components/Field";
import { Badge } from "../components/Badge";
import { DataTable, EmptyState } from "../components/DataTable";
import { Modal } from "../components/Modal";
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

export default function Attendance() {
  const [items, setItems] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [pin, setPin] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");
  const [simPin, setSimPin] = useState("1");
  const [showSim, setShowSim] = useState(false);

  async function load() {
    const qs = new URLSearchParams();
    if (pin) qs.set("pin", pin);
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    const res = await api<{ items: Row[]; total: number }>(
      `/api/attendance?${qs}`
    );
    setItems(res.items);
    setTotal(res.total);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  async function simulate(e: FormEvent) {
    e.preventDefault();
    await api("/api/attendance/simulate", {
      method: "POST",
      body: JSON.stringify({ pin: simPin, status: 0, verify_mode: 1 }),
    });
    setShowSim(false);
    await load();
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
        description="Punches from ADMS, Pull, simulate, and manual sources."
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
            <Button variant="secondary" onClick={() => load()}>
              Filter
            </Button>
            <Button onClick={() => setShowSim(true)}>Simulate punch</Button>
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
            <EmptyState title="No logs" description="Simulate a punch or wait for ADMS/Pull." />
          ) : null
        }
      >
        <thead>
          <tr>
            <th>PIN</th>
            <th>Time</th>
            <th>Status</th>
            <th>Verify</th>
            <th>Device</th>
            <th>Source</th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id}>
              <td className="mono">{r.pin}</td>
              <td className="mono">{r.punched_at}</td>
              <td>{r.status}</td>
              <td>{r.verify_mode}</td>
              <td className="mono">{r.device_sn}</td>
              <td>
                <Badge tone="accent">{r.source}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>

      {showSim && (
        <Modal title="Simulate punch" onClose={() => setShowSim(false)}>
          <form onSubmit={simulate}>
            <Field label="Employee PIN">
              <Input
                required
                value={simPin}
                onChange={(e) => setSimPin(e.target.value)}
                autoFocus
              />
            </Field>
            <div className="modal-actions">
              <Button type="button" variant="secondary" onClick={() => setShowSim(false)}>
                Cancel
              </Button>
              <Button type="submit">Punch</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
