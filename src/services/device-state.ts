import { getDb, getSetting } from "../db";
import { logActivity } from "./activity-log";

export type Device = {
  sn: string;
  name: string;
  last_seen: string | null;
  info: string;
  online: number;
  created_at: string;
};

export function touchDevice(
  sn: string,
  info?: Record<string, string>,
  name?: string
): Device {
  const existing = getDb()
    .query("SELECT * FROM devices WHERE sn = ?")
    .get(sn) as Device | null;

  const infoJson = JSON.stringify({
    ...(existing ? safeJson(existing.info) : {}),
    ...(info || {}),
  });

  if (existing) {
    return getDb()
      .query(
        `UPDATE devices SET last_seen = datetime('now'), online = 1, info = ?,
         name = COALESCE(NULLIF(?, ''), name)
         WHERE sn = ? RETURNING *`
      )
      .get(infoJson, name || "", sn) as Device;
  }

  const row = getDb()
    .query(
      `INSERT INTO devices (sn, name, last_seen, info, online)
       VALUES (?, ?, datetime('now'), ?, 1) RETURNING *`
    )
    .get(sn, name || sn, infoJson) as Device;

  logActivity("adms", `Registered device ${sn}`);
  return row;
}

function safeJson(s: string): Record<string, unknown> {
  try {
    return JSON.parse(s) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function listDevices(): Device[] {
  const thresholdSec = 120;
  getDb()
    .query(
      `UPDATE devices SET online = 0
       WHERE last_seen IS NULL
          OR datetime(last_seen) < datetime('now', ?)`
    )
    .run(`-${thresholdSec} seconds`);

  return getDb()
    .query("SELECT * FROM devices ORDER BY last_seen DESC")
    .all() as Device[];
}

export function getDevice(sn: string): Device | null {
  return (
    (getDb().query("SELECT * FROM devices WHERE sn = ?").get(sn) as Device | null) ??
    null
  );
}

export function deleteDevice(sn: string): void {
  getDb().query("DELETE FROM devices WHERE sn = ?").run(sn);
  getDb().query("DELETE FROM command_queue WHERE device_sn = ?").run(sn);
  logActivity("admin", `Removed device ${sn}`);
}

export function enqueueCommand(deviceSn: string, command: string): number {
  const result = getDb()
    .query(
      `INSERT INTO command_queue (device_sn, command) VALUES (?, ?) RETURNING id`
    )
    .get(deviceSn, command) as { id: number };
  logActivity("adms", `Queued command for ${deviceSn}: ${command}`, {
    id: result.id,
  });
  return result.id;
}

export function dequeueCommand(deviceSn: string): { id: number; command: string } | null {
  const row = getDb()
    .query(
      `SELECT id, command FROM command_queue
       WHERE device_sn = ? AND status = 'pending'
       ORDER BY id ASC LIMIT 1`
    )
    .get(deviceSn) as { id: number; command: string } | null;
  if (!row) return null;
  getDb()
    .query(
      `UPDATE command_queue SET status = 'sent', updated_at = datetime('now') WHERE id = ?`
    )
    .run(row.id);
  return row;
}

export function completeCommand(
  deviceSn: string,
  id: number,
  result: string,
  returnCode?: string
): void {
  getDb()
    .query(
      `UPDATE command_queue SET status = 'done', result = ?, updated_at = datetime('now')
       WHERE id = ? AND device_sn = ?`
    )
    .run(`${returnCode ?? ""} ${result}`.trim(), id, deviceSn);
  logActivity("adms", `Command ${id} result from ${deviceSn}: ${result}`);
}

export function listCommands(deviceSn?: string, limit = 50) {
  if (deviceSn) {
    return getDb()
      .query(
        `SELECT * FROM command_queue WHERE device_sn = ?
         ORDER BY id DESC LIMIT ?`
      )
      .all(deviceSn, limit);
  }
  return getDb()
    .query(`SELECT * FROM command_queue ORDER BY id DESC LIMIT ?`)
    .all(limit);
}

export function virtualDeviceSummary() {
  return {
    sn: getSetting("device_sn", "ZKMOCK001"),
    name: getSetting("device_name", "ZKTeco Mock Device"),
    firmware: getSetting("firmware", "Ver 6.60 Mock"),
    timezone: getSetting("timezone", "UTC"),
    pull_port: getSetting("pull_port", "4370"),
    type: "virtual",
  };
}
