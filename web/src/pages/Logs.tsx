import { useEffect, useState } from "react";
import { api } from "../api";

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

  async function load(cat = category) {
    const qs = new URLSearchParams({ limit: "200" });
    if (cat) qs.set("category", cat);
    const res = await api<{ items: Log[] }>(`/api/logs?${qs}`);
    setItems(res.items);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
    const t = setInterval(() => load().catch(() => {}), 5000);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      <div className="page-header">
        <h2>Activity logs</h2>
        <div className="toolbar">
          <select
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
          </select>
          <button className="secondary" onClick={() => load()}>
            Refresh
          </button>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="panel log-list">
        {items.map((a) => (
          <div className="log-item" key={a.id}>
            <div className="meta">
              {a.created_at} · <span className="badge">{a.category}</span>
            </div>
            {a.message}
          </div>
        ))}
        {items.length === 0 && <div className="log-item muted">No logs</div>}
      </div>
    </>
  );
}
