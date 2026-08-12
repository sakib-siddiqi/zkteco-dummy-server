import { Elysia, t } from "elysia";
import { requireAuth } from "./auth";
import {
  importEmployees,
  listEmployees,
  type EmployeeInput,
} from "../services/employees";
import { listAttendance } from "../services/attendance";

function parseCsv(text: string): EmployeeInput[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const header = lines[0].toLowerCase().split(",").map((h) => h.trim());
  const hasHeader =
    header.includes("pin") || header.includes("userid") || header.includes("id");

  const start = hasHeader ? 1 : 0;
  const col = (name: string, fallback: number) => {
    const i = header.indexOf(name);
    return i >= 0 ? i : fallback;
  };

  const pinIdx = hasHeader
    ? col("pin", col("userid", col("id", 0)))
    : 0;
  const nameIdx = hasHeader ? col("name", 1) : 1;
  const cardIdx = hasHeader ? col("card", 2) : 2;
  const passwordIdx = hasHeader ? col("password", 3) : 3;
  const privilegeIdx = hasHeader ? col("privilege", 4) : 4;
  const groupIdx = hasHeader ? col("group_id", col("group", 5)) : 5;

  const rows: EmployeeInput[] = [];
  for (let i = start; i < lines.length; i++) {
    const parts = lines[i].split(",").map((p) => p.trim().replace(/^"|"$/g, ""));
    if (!parts[pinIdx]) continue;
    rows.push({
      pin: parts[pinIdx],
      name: parts[nameIdx] || "",
      card: parts[cardIdx] || "",
      password: parts[passwordIdx] || "",
      privilege: parts[privilegeIdx] ? Number(parts[privilegeIdx]) : 0,
      group_id: parts[groupIdx] ? Number(parts[groupIdx]) : 1,
    });
  }
  return rows;
}

export const importExportRoutes = new Elysia({ prefix: "/api" })
  .get("/export/employees", ({ request, set, query }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    const items = listEmployees();
    if (query.format === "json") {
      return items;
    }
    const header = "pin,name,card,password,privilege,group_id,active";
    const lines = items.map(
      (e) =>
        `${e.pin},${csvEscape(e.name)},${e.card},${e.password},${e.privilege},${e.group_id},${e.active}`
    );
    set.headers["Content-Type"] = "text/csv; charset=utf-8";
    set.headers["Content-Disposition"] =
      'attachment; filename="employees.csv"';
    return [header, ...lines].join("\n");
  })
  .get("/export/attendance", ({ request, set, query }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    const { items } = listAttendance({
      from: query.from,
      to: query.to,
      limit: 10000,
    });
    if (query.format === "json") {
      return items;
    }
    const header =
      "pin,punched_at,status,verify_mode,workcode,device_sn,source";
    const lines = items.map(
      (a) =>
        `${a.pin},${a.punched_at},${a.status},${a.verify_mode},${a.workcode},${a.device_sn},${a.source}`
    );
    set.headers["Content-Type"] = "text/csv; charset=utf-8";
    set.headers["Content-Disposition"] =
      'attachment; filename="attendance.csv"';
    return [header, ...lines].join("\n");
  })
  .post(
    "/import/employees",
    async ({ request, set, body }) => {
      const auth = requireAuth(request);
      if ("error" in auth) {
        set.status = auth.status;
        return { error: auth.error };
      }

      let rows: EmployeeInput[] = [];
      if (body.format === "json" && Array.isArray(body.data)) {
        rows = body.data as EmployeeInput[];
      } else if (typeof body.csv === "string") {
        rows = parseCsv(body.csv);
      } else {
        set.status = 400;
        return { error: "Provide csv string or json data array" };
      }

      const result = importEmployees(rows, body.mode === "replace" ? "replace" : "upsert");
      return result;
    },
    {
      body: t.Object({
        csv: t.Optional(t.String()),
        data: t.Optional(t.Array(t.Any())),
        format: t.Optional(t.String()),
        mode: t.Optional(t.Union([t.Literal("upsert"), t.Literal("replace")])),
      }),
    }
  );

function csvEscape(s: string): string {
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}
