import { FormEvent, useState } from "react";
import { api } from "../api";

export default function ImportExport() {
  const [csv, setCsv] = useState(
    "pin,name,card,password,privilege,group_id\n1,Alice,,1234,0,1\n2,Bob,,5678,0,1\n"
  );
  const [mode, setMode] = useState<"upsert" | "replace">("upsert");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  async function doImport(e: FormEvent) {
    e.preventDefault();
    setError("");
    setResult("");
    try {
      const res = await api<{ imported: number; errors: string[] }>(
        "/api/import/employees",
        {
          method: "POST",
          body: JSON.stringify({ csv, mode }),
        }
      );
      setResult(
        `Imported ${res.imported}` +
          (res.errors.length ? ` · ${res.errors.length} errors: ${res.errors.slice(0, 5).join("; ")}` : "")
      );
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function download(path: string) {
    window.open(path, "_blank");
  }

  return (
    <>
      <div className="page-header">
        <h2>Import / Export</h2>
      </div>

      <div className="panel" style={{ padding: "1rem", marginBottom: "1rem" }}>
        <h3 style={{ marginTop: 0 }}>Export</h3>
        <div className="toolbar">
          <button className="secondary" onClick={() => download("/api/export/employees")}>
            Employees CSV
          </button>
          <button
            className="secondary"
            onClick={() => download("/api/export/employees?format=json")}
          >
            Employees JSON
          </button>
          <button className="secondary" onClick={() => download("/api/export/attendance")}>
            Attendance CSV
          </button>
          <button
            className="secondary"
            onClick={() => download("/api/export/attendance?format=json")}
          >
            Attendance JSON
          </button>
        </div>
      </div>

      <form className="panel" style={{ padding: "1rem" }} onSubmit={doImport}>
        <h3 style={{ marginTop: 0 }}>Import employees (CSV)</h3>
        <p className="muted">
          Header optional. Columns: pin, name, card, password, privilege, group_id
        </p>
        <div className="field">
          <label>Mode</label>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as "upsert" | "replace")}
          >
            <option value="upsert">Upsert by PIN</option>
            <option value="replace">Replace all</option>
          </select>
        </div>
        <div className="field">
          <label>CSV</label>
          <textarea rows={10} value={csv} onChange={(e) => setCsv(e.target.value)} />
        </div>
        {error && <p className="error">{error}</p>}
        {result && <p style={{ color: "var(--ok)" }}>{result}</p>}
        <button type="submit">Import</button>
      </form>
    </>
  );
}
