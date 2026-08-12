import { useEffect, useState } from "react";
import { api } from "../api";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { Select } from "../components/Field";
import { Badge } from "../components/Badge";
import { Card } from "../components/Card";
import { Alert } from "../components/Alert";

type Log = {
  id: number;
  category: string;
  message: string;
  created_at: string;
};

export default function Logs() {
  const [items, setItems] = useState<Log[]>([]);
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  async function load(cat = category) {
    const qs = new URLSearchParams({ limit: "200" });
    if (cat) qs.set("category", cat);
    const res = await api<{ items: Log[] }>(`/api/logs?${qs}`);
    setItems(res.items);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
    const t = setInterval(() => {
      load().catch(() => {});
      setTick((n) => n + 1);
    }, 5000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="page-enter">
      <PageHeader
        title="Activity logs"
        description="Protocol and admin events across ADMS, Pull, and the console."
        actions={
          <>
            <span className="muted" style={{ fontSize: "0.8rem" }}>
              <span className="live-dot" />
              auto-refresh · {tick}
            </span>
            <Select
              style={{ width: 140 }}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                load(e.target.value);
              }}
            >
              <option value="">All</option>
              <option value="admin">admin</option>
              <option value="adms">adms</option>
              <option value="pull">pull</option>
              <option value="attendance">attendance</option>
            </Select>
            <Button variant="secondary" onClick={() => load()}>
              Refresh
            </Button>
          </>
        }
      />
      {error && <Alert>{error}</Alert>}
      <Card>
        <div className="log-list">
          {items.map((a) => (
            <div className="log-item" key={a.id}>
              <div className="meta">
                {a.created_at} · <Badge tone="accent">{a.category}</Badge>
              </div>
              {a.message}
            </div>
          ))}
          {items.length === 0 && <div className="log-item muted">No logs</div>}
        </div>
      </Card>
    </div>
  );
}
