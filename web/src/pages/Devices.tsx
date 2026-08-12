import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";

type Device = {
  sn: string;
  name: string;
  last_seen: string | null;
  online: number;
};

const PRESETS = [
  "CHECK",
  "INFO",
  "REBOOT",
  "CLEAR LOG",
  "DATA QUERY USERINFO",
];

export default function Devices() {
  const [virtual, setVirtual] = useState<{ sn: string; name: string } | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [commands, setCommands] = useState<any[]>([]);
  const [sn, setSn] = useState("");
  const [command, setCommand] = useState("CHECK");
  const [error, setError] = useState("");

  async function load() {
    const res = await api<{
      virtual: { sn: string; name: string };
      devices: Device[];
    }>("/api/devices");
    setVirtual(res.virtual);
    setDevices(res.devices);
    if (!sn && res.devices[0]) setSn(res.devices[0].sn);
    else if (!sn) setSn(res.virtual.sn);
    const cmds = await api<{ items: any[] }>("/api/devices/commands");
    setCommands(cmds.items);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  async function queue(e: FormEvent) {
    e.preventDefault();
    if (!sn || !command) return;
    await api(`/api/devices/${encodeURIComponent(sn)}/commands`, {
      method: "POST",
      body: JSON.stringify({ command }),
    });
    await load();
  }

  async function remove(deviceSn: string) {
    if (!confirm(`Remove device ${deviceSn}?`)) return;
    await api(`/api/devices/${encodeURIComponent(deviceSn)}`, { method: "DELETE" });
    await load();
  }

  return (
    <>
      <div className="page-header">
        <h2>Devices</h2>
        <button className="secondary" onClick={() => load()}>
          Refresh
        </button>
      </div>
      {error && <p className="error">{error}</p>}

      {virtual && (
        <div className="panel" style={{ padding: "1rem", marginBottom: "1rem" }}>
          <strong>Virtual Pull device</strong>
          <div className="muted" style={{ marginTop: 4 }}>
            SN <span className="mono">{virtual.sn}</span> · {virtual.name} — always available on TCP 4370
          </div>
        </div>
      )}

      <div className="panel" style={{ marginBottom: "1rem" }}>
        <table>
          <thead>
            <tr>
              <th>SN</th>
              <th>Name</th>
              <th>Last seen</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d) => (
              <tr key={d.sn}>
                <td className="mono">{d.sn}</td>
                <td>{d.name}</td>
                <td className="mono">{d.last_seen || "—"}</td>
                <td>
                  <span className={`badge ${d.online ? "ok" : "off"}`}>
                    {d.online ? "online" : "offline"}
                  </span>
                </td>
                <td>
                  <button className="danger" onClick={() => remove(d.sn)}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {devices.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  No ADMS devices registered yet. Configure a real device to push to this server.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="panel" style={{ padding: "1rem", marginBottom: "1rem" }}>
        <h3 style={{ marginTop: 0 }}>Queue ADMS command</h3>
        <form className="toolbar" onSubmit={queue}>
          <input
            style={{ width: 160 }}
            placeholder="Device SN"
            value={sn}
            onChange={(e) => setSn(e.target.value)}
          />
          <select
            style={{ width: 200 }}
            value={PRESETS.includes(command) ? command : ""}
            onChange={(e) => e.target.value && setCommand(e.target.value)}
          >
            <option value="">Presets…</option>
            {PRESETS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <input
            style={{ flex: 1, minWidth: 180 }}
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Command text"
          />
          <button type="submit">Queue</button>
        </form>
      </div>

      <div className="panel">
        <div style={{ padding: "0.75rem 0.85rem", borderBottom: "1px solid var(--border)" }}>
          <strong>Command history</strong>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>SN</th>
              <th>Command</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {commands.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td className="mono">{c.device_sn}</td>
                <td className="mono">{c.command}</td>
                <td>
                  <span className="badge">{c.status}</span>
                </td>
                <td className="mono">{c.created_at}</td>
              </tr>
            ))}
            {commands.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  No commands
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
