import { getDb, getSetting } from "../db";
import { logActivity } from "./activity-log";
import { getEmployeeByPin } from "./employees";
import {
  isKnownPunchStatus,
  isKnownVerifyMode,
  punchStatusName,
  verifyModeName,
} from "./attendance-types";

export type AttendanceLog = {
  id: number;
  pin: string;
  punched_at: string;
  status: number;
  verify_mode: number;
  workcode: number;
  device_sn: string;
  source: string;
  created_at: string;
};

export type AttendanceInput = {
  pin: string;
  punched_at?: string;
  status?: number;
  verify_mode?: number;
  workcode?: number;
  device_sn?: string;
  source?: string;
};

export type EmployeePunchInput = {
  pin: string;
  verify_mode: number;
  status?: number;
  punched_at?: string;
  workcode?: number;
  device_sn?: string;
};

export function addAttendance(input: AttendanceInput): AttendanceLog {
  const sn = input.device_sn || getSetting("device_sn", "ZKMOCK001");
  const punched_at =
    input.punched_at ||
    new Date().toISOString().replace("T", " ").slice(0, 19);

  const row = getDb()
    .query(
      `INSERT INTO attendance_logs
        (pin, punched_at, status, verify_mode, workcode, device_sn, source)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       RETURNING *`
    )
    .get(
      String(input.pin),
      punched_at,
      input.status ?? 0,
      input.verify_mode ?? 1,
      input.workcode ?? 0,
      sn,
      input.source ?? "manual"
    ) as AttendanceLog;

  logActivity(
    "attendance",
    `Punch pin=${row.pin} ${verifyModeName(row.verify_mode)} ${punchStatusName(row.status)} at ${row.punched_at}`,
    {
      source: row.source,
      device_sn: row.device_sn,
      verify_mode: row.verify_mode,
      status: row.status,
    }
  );
  return row;
}

export function submitEmployeeAttendance(input: EmployeePunchInput): AttendanceLog {
  const pin = String(input.pin).trim();
  if (!pin) throw new Error("PIN is required");

  const employee = getEmployeeByPin(pin);
  if (!employee) throw new Error("Employee not found");
  if (!employee.active) throw new Error("Employee is inactive");

  if (!isKnownVerifyMode(input.verify_mode)) {
    throw new Error("Unknown attendance type");
  }
  const status = input.status ?? 0;
  if (!isKnownPunchStatus(status)) {
    throw new Error("Unknown punch status");
  }

  return addAttendance({
    pin,
    punched_at: input.punched_at,
    status,
    verify_mode: input.verify_mode,
    workcode: input.workcode,
    device_sn: input.device_sn,
    source: "manual",
  });
}

export function listAttendance(opts: {
  pin?: string;
  device_sn?: string;
  from?: string;
  to?: string;
  verify_mode?: number;
  status?: number;
  limit?: number;
  offset?: number;
}): { items: AttendanceLog[]; total: number } {
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (opts.pin) {
    clauses.push("pin = ?");
    params.push(opts.pin);
  }
  if (opts.device_sn) {
    clauses.push("device_sn = ?");
    params.push(opts.device_sn);
  }
  if (opts.from) {
    clauses.push("punched_at >= ?");
    params.push(opts.from);
  }
  if (opts.to) {
    clauses.push("punched_at <= ?");
    params.push(opts.to);
  }
  if (opts.verify_mode != null) {
    clauses.push("verify_mode = ?");
    params.push(opts.verify_mode);
  }
  if (opts.status != null) {
    clauses.push("status = ?");
    params.push(opts.status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const limit = opts.limit ?? 200;
  const offset = opts.offset ?? 0;
  const total = (
    getDb()
      .query(`SELECT COUNT(*) as c FROM attendance_logs ${where}`)
      .get(...params) as { c: number }
  ).c;
  const items = getDb()
    .query(
      `SELECT * FROM attendance_logs ${where}
       ORDER BY punched_at DESC, id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as AttendanceLog[];
  return { items, total };
}

export function clearAttendance(opts?: { before?: string }): number {
  let r;
  if (opts?.before) {
    r = getDb()
      .query("DELETE FROM attendance_logs WHERE punched_at < ?")
      .run(opts.before);
  } else {
    r = getDb().query("DELETE FROM attendance_logs").run();
  }
  logActivity("admin", `Cleared attendance logs (${r.changes})`);
  return r.changes;
}

export function countToday(): number {
  const today = new Date().toISOString().slice(0, 10);
  return (
    getDb()
      .query(
        "SELECT COUNT(*) as c FROM attendance_logs WHERE punched_at LIKE ?"
      )
      .get(`${today}%`) as { c: number }
  ).c;
}

export function attendanceCount(): number {
  return (
    getDb()
      .query("SELECT COUNT(*) as c FROM attendance_logs")
      .get() as { c: number }
  ).c;
}
