import { FormEvent, useState } from "react";
import { api } from "../api";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { Field, Select, Textarea } from "../components/Field";
import { Card } from "../components/Card";
import { Alert } from "../components/Alert";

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
          (res.errors.length
            ? ` · ${res.errors.length} errors: ${res.errors.slice(0, 5).join("; ")}`
            : "")
      );
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function download(path: string) {
    window.open(path, "_blank");
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="Import / Export"
        description="Move employee and attendance data in or out as CSV or JSON."
      />

      <div className="split-2">
        <Card padded>
          <h3 style={{ margin: "0 0 8px", fontSize: "1rem" }}>Export</h3>
          <p className="muted" style={{ marginTop: 0, fontSize: "0.875rem" }}>
            Downloads use your current session cookie.
          </p>
          <div className="toolbar" style={{ marginTop: 12 }}>
            <Button variant="secondary" onClick={() => download("/api/export/employees")}>
              Employees CSV
            </Button>
            <Button
              variant="secondary"
              onClick={() => download("/api/export/employees?format=json")}
            >
              Employees JSON
            </Button>
            <Button variant="secondary" onClick={() => download("/api/export/attendance")}>
              Attendance CSV
            </Button>
            <Button
              variant="secondary"
              onClick={() => download("/api/export/attendance?format=json")}
            >
              Attendance JSON
            </Button>
          </div>
        </Card>

        <Card padded>
          <form onSubmit={doImport}>
            <h3 style={{ margin: "0 0 8px", fontSize: "1rem" }}>Import employees</h3>
            <p className="muted" style={{ marginTop: 0, fontSize: "0.875rem" }}>
              Header optional. Columns: pin, name, card, password, privilege, group_id
            </p>
            <Field label="Mode">
              <Select
                value={mode}
                onChange={(e) => setMode(e.target.value as "upsert" | "replace")}
              >
                <option value="upsert">Upsert by PIN</option>
                <option value="replace">Replace all</option>
              </Select>
            </Field>
            <Field label="CSV">
              <Textarea rows={10} value={csv} onChange={(e) => setCsv(e.target.value)} />
            </Field>
            {error && <Alert>{error}</Alert>}
            {result && <Alert tone="ok">{result}</Alert>}
            <Button type="submit">Import</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
