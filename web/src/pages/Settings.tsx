import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";

export default function Settings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [runtime, setRuntime] = useState<{ http_port: string; pull_port: string; note: string } | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ settings: Record<string, string>; runtime: typeof runtime }>(
      "/api/settings"
    ).then((r) => {
      setSettings(r.settings);
      setRuntime(r.runtime);
    });
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      const res = await api<{ settings: Record<string, string> }>("/api/settings", {
        method: "PUT",
        body: JSON.stringify({ settings }),
      });
      setSettings(res.settings);
      setMsg("Settings saved");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const fields = [
    ["device_sn", "Virtual device SN"],
    ["device_name", "Device name"],
    ["firmware", "Firmware label"],
    ["timezone", "Timezone"],
    ["pull_password", "Pull/SDK password (empty = none)"],
    ["ErrorDelay", "ADMS ErrorDelay"],
    ["Delay", "ADMS Delay"],
    ["TransTimes", "ADMS TransTimes"],
    ["TransInterval", "ADMS TransInterval"],
    ["Realtime", "ADMS Realtime"],
  ] as const;

  return (
    <>
      <div className="page-header">
        <h2>Device settings</h2>
      </div>
      {runtime && (
        <p className="muted" style={{ marginTop: 0 }}>
          Runtime ports — HTTP {runtime.http_port}, Pull {runtime.pull_port}. {runtime.note}
        </p>
      )}
      <form className="panel" style={{ padding: "1rem" }} onSubmit={save}>
        <div className="form-grid">
          {fields.map(([key, label]) => (
            <div className="field" key={key}>
              <label>{label}</label>
              <input
                value={settings[key] ?? ""}
                onChange={(e) =>
                  setSettings({ ...settings, [key]: e.target.value })
                }
              />
            </div>
          ))}
        </div>
        {error && <p className="error">{error}</p>}
        {msg && <p style={{ color: "var(--ok)" }}>{msg}</p>}
        <button type="submit">Save settings</button>
      </form>
    </>
  );
}
