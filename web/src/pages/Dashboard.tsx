import { useEffect, useState } from "react";
import { api } from "../api";

type Dash = {
  virtual: { sn: string; name: string; firmware: string; pull_port: string };
  stats: {
    employees: number;
    attendance_total: number;
    attendance_today: number;
    devices_online: number;
    devices_total: number;
  };
  ports: { http: string; pull: string };
  recent_activity: { id: number; category: string; message: string; created_at: string }[];
};

export default function Dashboard() {
  const [data, setData] = useState<Dash | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Dash>("/api/dashboard")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading dashboard…</p>;

  return (
    <>
      <div className="page-header">
        <h2>Dashboard</h2>
        <span className="muted mono">
          HTTP :{data.ports.http} · Pull TCP :{data.ports.pull}
        </span>
      </div>
      <div className="cards">
        <div className="card">
          <div className="label">Employees</div>
          <div className="value">{data.stats.employees}</div>
        </div>
        <div className="card">
          <div className="label">Today punches</div>
          <div className="value">{data.stats.attendance_today}</div>
        </div>
        <div className="card">
          <div className="label">Total attendance</div>
          <div className="value">{data.stats.attendance_total}</div>
        </div>
        <div className="card">
          <div className="label">ADMS devices online</div>
          <div className="value">
            {data.stats.devices_online}/{data.stats.devices_total}
          </div>
        </div>
      </div>
      <div className="panel" style={{ marginBottom: "1rem", padding: "1rem" }}>
        <strong>Virtual device</strong>
        <div className="muted" style={{ marginTop: 6 }}>
          SN <span className="mono">{data.virtual.sn}</span> · {data.virtual.name} ·{" "}
          {data.virtual.firmware}
        </div>
        <div className="muted" style={{ marginTop: 4, fontSize: "0.85rem" }}>
          Point Pull/SDK clients to this host on TCP {data.ports.pull}. Point real device ADMS to{" "}
          <span className="mono">http://&lt;host&gt;:{data.ports.http}</span>
        </div>
      </div>
      <div className="panel">
        <div style={{ padding: "0.75rem 0.85rem", borderBottom: "1px solid var(--border)" }}>
          <strong>Recent activity</strong>
        </div>
        <div className="log-list">
          {data.recent_activity.length === 0 && (
            <div className="log-item muted">No activity yet</div>
          )}
          {data.recent_activity.map((a) => (
            <div className="log-item" key={a.id}>
              <div className="meta">
                {a.created_at} · <span className="badge">{a.category}</span>
              </div>
              {a.message}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
