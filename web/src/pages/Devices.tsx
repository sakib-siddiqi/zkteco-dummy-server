import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { Input, Select } from "../components/Field";
import { Badge } from "../components/Badge";
import { Card } from "../components/Card";
import { DataTable, EmptyState } from "../components/DataTable";
import { Alert } from "../components/Alert";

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
    <div className="page-enter">
      <PageHeader
        title="Devices"
        description="Virtual Pull device and ADMS-registered peers."
        actions={
          <Button variant="secondary" onClick={() => load()}>
            Refresh
          </Button>
        }
      />
      {error && <Alert>{error}</Alert>}

      {virtual && (
        <Card className="status-strip" style={{ marginBottom: 16 }}>
          <div>
            <div className="title">Virtual Pull device</div>
            <div className="muted" style={{ marginTop: 4, fontSize: "0.875rem" }}>
              Always available on TCP 4370
            </div>
          </div>
          <span className="chip mono">{virtual.sn}</span>
          <span className="muted">{virtual.name}</span>
          <Badge tone="ok">online</Badge>
        </Card>
      )}

      <div style={{ marginBottom: 16 }}>
        <DataTable
          empty={
            devices.length === 0 ? (
              <EmptyState
                title="No ADMS devices yet"
                description="Point a real device’s cloud URL at this server."
              />
            ) : null
          }
        >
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
                  <Badge tone={d.online ? "ok" : "off"}>
                    {d.online ? "online" : "offline"}
                  </Badge>
                </td>
                <td>
                  <Button variant="danger" size="sm" onClick={() => remove(d.sn)}>
                    Remove
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      </div>

      <Card padded style={{ marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: "1rem" }}>Queue ADMS command</h3>
        <form className="toolbar" onSubmit={queue}>
          <Input
            style={{ width: 160 }}
            placeholder="Device SN"
            value={sn}
            onChange={(e) => setSn(e.target.value)}
          />
          <Select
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
          </Select>
          <Input
            style={{ flex: 1, minWidth: 180 }}
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Command text"
          />
          <Button type="submit">Queue</Button>
        </form>
      </Card>

      <PageHeader title="Command history" />
      <DataTable
        empty={commands.length === 0 ? <EmptyState title="No commands" /> : null}
      >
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
                <Badge>{c.status}</Badge>
              </td>
              <td className="mono">{c.created_at}</td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}
