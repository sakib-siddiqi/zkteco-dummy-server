import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { Field, Input } from "../components/Field";
import { Alert } from "../components/Alert";

export default function Settings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [runtime, setRuntime] = useState<{
    http_port: string;
    pull_port: string;
    note: string;
  } | null>(null);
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

  function set(key: string, value: string) {
    setSettings({ ...settings, [key]: value });
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="Device settings"
        description="Identity and protocol options for the virtual device and ADMS handshake."
      />
      {runtime && (
        <p className="muted" style={{ marginTop: 0 }}>
          Runtime ports — HTTP {runtime.http_port}, Pull {runtime.pull_port}.{" "}
          {runtime.note}
        </p>
      )}
      <form onSubmit={save}>
        <fieldset className="fieldset">
          <legend>Identity</legend>
          <div className="form-grid">
            <Field label="Virtual device SN">
              <Input
                value={settings.device_sn ?? ""}
                onChange={(e) => set("device_sn", e.target.value)}
              />
            </Field>
            <Field label="Device name">
              <Input
                value={settings.device_name ?? ""}
                onChange={(e) => set("device_name", e.target.value)}
              />
            </Field>
            <Field label="Firmware label">
              <Input
                value={settings.firmware ?? ""}
                onChange={(e) => set("firmware", e.target.value)}
              />
            </Field>
            <Field label="Timezone">
              <Input
                value={settings.timezone ?? ""}
                onChange={(e) => set("timezone", e.target.value)}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="fieldset">
          <legend>Pull / SDK</legend>
          <Field label="Communication password (empty = none)">
            <Input
              value={settings.pull_password ?? ""}
              onChange={(e) => set("pull_password", e.target.value)}
            />
          </Field>
        </fieldset>

        <fieldset className="fieldset">
          <legend>ADMS options</legend>
          <div className="form-grid">
            <Field label="ErrorDelay">
              <Input
                value={settings.ErrorDelay ?? ""}
                onChange={(e) => set("ErrorDelay", e.target.value)}
              />
            </Field>
            <Field label="Delay">
              <Input
                value={settings.Delay ?? ""}
                onChange={(e) => set("Delay", e.target.value)}
              />
            </Field>
            <Field label="TransTimes">
              <Input
                value={settings.TransTimes ?? ""}
                onChange={(e) => set("TransTimes", e.target.value)}
              />
            </Field>
            <Field label="TransInterval">
              <Input
                value={settings.TransInterval ?? ""}
                onChange={(e) => set("TransInterval", e.target.value)}
              />
            </Field>
            <Field label="Realtime">
              <Input
                value={settings.Realtime ?? ""}
                onChange={(e) => set("Realtime", e.target.value)}
              />
            </Field>
          </div>
        </fieldset>

        {error && <Alert>{error}</Alert>}
        {msg && <Alert tone="ok">{msg}</Alert>}
        <Button type="submit">Save settings</Button>
      </form>
    </div>
  );
}
