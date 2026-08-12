import { setSetting, getSetting } from "../db";
import { addAttendance } from "../services/attendance";
import { upsertEmployeeByPin } from "../services/employees";
import { logActivity } from "../services/activity-log";

export function parseAttLog(body: string, deviceSn: string): number {
  let count = 0;
  const lines = body.split(/\r?\n/).filter((l) => l.trim());
  for (const line of lines) {
    // PIN\tDateTime\tStatus\tVerify\tWorkcode\t...
    const parts = line.split("\t");
    if (parts.length < 2) continue;
    const pin = parts[0].trim();
    const punched_at = normalizeTs(parts[1].trim());
    const status = parts[2] ? Number(parts[2]) : 0;
    const verify_mode = parts[3] ? Number(parts[3]) : 1;
    const workcode = parts[4] ? Number(parts[4]) : 0;
    if (!pin || !punched_at) continue;
    addAttendance({
      pin,
      punched_at,
      status,
      verify_mode,
      workcode,
      device_sn: deviceSn,
      source: "adms",
    });
    count++;
  }
  if (count) setSetting("AttLogStamp", String(Date.now()));
  return count;
}

export function parseOperLog(body: string, deviceSn: string): number {
  let count = 0;
  const lines = body.split(/\r?\n/).filter((l) => l.trim());
  for (const line of lines) {
    // USER PIN=...\tName=...\tPasswd=...\tCard=...\tGrp=...\tTZ=...
    if (line.startsWith("USER ")) {
      const fields = parseKv(line.slice(5));
      const pin = fields.PIN || fields.pin;
      if (!pin) continue;
      upsertEmployeeByPin({
        pin,
        name: fields.Name || fields.name || "",
        password: fields.Passwd || fields.password || "",
        card: fields.Card || fields.card || "",
        group_id: fields.Grp ? Number(fields.Grp) : 1,
        privilege: fields.Pri ? Number(fields.Pri) : 0,
        tz: fields.TZ || undefined,
      });
      count++;
      logActivity("adms", `OPERLOG user ${pin} from ${deviceSn}`);
    }
  }
  if (count) setSetting("OpLogStamp", String(Date.now()));
  return count;
}

function parseKv(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of s.split("\t")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    out[part.slice(0, eq).trim()] = part.slice(eq + 1).trim();
  }
  return out;
}

function normalizeTs(ts: string): string {
  // Accept "YYYY-MM-DD HH:MM:SS" or "YYYY-MM-DDTHH:MM:SS"
  return ts.replace("T", " ").slice(0, 19);
}

export function buildPushOptions(sn: string): string {
  const keys = [
    "ErrorDelay",
    "Delay",
    "TransTimes",
    "TransInterval",
    "TransFlag",
    "Realtime",
    "Encrypt",
    "AttLogStamp",
    "OpLogStamp",
    "AttPhotoStamp",
  ];
  const lines = [`GET OPTION FROM: ${sn}`];
  for (const k of keys) {
    lines.push(`${k}=${getSetting(k, "0")}`);
  }
  lines.push(`TimeZone=${getSetting("timezone", "UTC")}`);
  lines.push("Timeout=60");
  lines.push("SyncTime=3600");
  lines.push("ServerVer=ZKMock 1.0");
  return lines.join("\n");
}
