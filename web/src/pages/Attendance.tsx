import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";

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
    <>
      <div className="page-header">
        <h2>Attendance ({total})</h2>
        <div className="toolbar">
          <input
            style={{ width: 100 }}
            placeholder="PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          <input
            type="date"
            style={{ width: 150 }}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <input
            type="date"
            style={{ width: 150 }}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <button className="secondary" onClick={() => load()}>
            Filter
          </button>
          <button onClick={() => setShowSim(true)}>Simulate punch</button>
          <button className="danger" onClick={clearAll}>
            Clear all
          </button>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="panel">
        <table>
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
                  <span className="badge">{r.source}</span>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  No logs
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showSim && (
        <div className="modal-backdrop" onClick={() => setShowSim(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={simulate}>
            <h3>Simulate punch</h3>
            <div className="field">
              <label>Employee PIN</label>
              <input
                required
                value={simPin}
                onChange={(e) => setSimPin(e.target.value)}
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setShowSim(false)}>
                Cancel
              </button>
              <button type="submit">Punch</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
