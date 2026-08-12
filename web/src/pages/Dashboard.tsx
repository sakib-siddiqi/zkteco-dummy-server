import { useEffect, useState } from "react";
import { api } from "../api";
import { PageHeader } from "../components/PageHeader";
import { Card, StatCard } from "../components/Card";
import { Badge } from "../components/Badge";
import { Alert } from "../components/Alert";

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
  recent_activity: {
    id: number;
    category: string;
    message: string;
    created_at: string;
  }[];
};

export default function Dashboard() {
  const [data, setData] = useState<Dash | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Dash>("/api/dashboard")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <p className="muted">Loading dashboard…</p>;

  return (
    <div className="page-enter">
      <PageHeader
        title="Dashboard"
        description="Virtual device health, punches, and recent protocol activity."
      />
      <div className="stats-grid">
        <StatCard label="Employees" value={data.stats.employees} />
        <StatCard label="Today punches" value={data.stats.attendance_today} />
        <StatCard label="Total attendance" value={data.stats.attendance_total} />
        <StatCard
          label="ADMS online"
          value={`${data.stats.devices_online}/${data.stats.devices_total}`}
        />
      </div>

      <Card className="status-strip" style={{ marginBottom: 16 }}>
        <div>
          <div className="title">Virtual device</div>
          <div className="muted" style={{ marginTop: 4, fontSize: "0.875rem" }}>
            {data.virtual.name} · {data.virtual.firmware}
          </div>
        </div>
        <span className="chip mono">{data.virtual.sn}</span>
        <span className="muted">
          Point Pull clients to TCP <span className="mono">:{data.ports.pull}</span>
          {" · "}
          ADMS to{" "}
          <span className="mono">
            http://&lt;host&gt;:{data.ports.http}
          </span>
        </span>
      </Card>

      <Card>
        <div
          style={{
            padding: "12px 16px",
            borderBottom: "1px solid var(--border)",
            fontWeight: 600,
          }}
        >
          Recent activity
        </div>
        <div className="log-list">
          {data.recent_activity.length === 0 && (
            <div className="log-item muted">No activity yet</div>
          )}
          {data.recent_activity.map((a) => (
            <div className="log-item" key={a.id}>
              <div className="meta">
                {a.created_at} · <Badge tone="accent">{a.category}</Badge>
              </div>
              {a.message}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
