import { getDb } from "../db";
import { logActivity } from "./activity-log";

export type Employee = {
  id: number;
  pin: string;
  name: string;
  password: string;
  card: string;
  group_id: number;
  privilege: number;
  tz: string;
  active: number;
  created_at: string;
  updated_at: string;
};

export type EmployeeInput = {
  pin: string;
  name?: string;
  password?: string;
  card?: string;
  group_id?: number;
  privilege?: number;
  tz?: string;
  active?: number;
};

export function listEmployees(q?: string): Employee[] {
  if (q) {
    const like = `%${q}%`;
    return getDb()
      .query(
        `SELECT * FROM employees
         WHERE pin LIKE ? OR name LIKE ? OR card LIKE ?
         ORDER BY CAST(pin AS INTEGER), pin`
      )
      .all(like, like, like) as Employee[];
  }
  return getDb()
    .query(
      "SELECT * FROM employees ORDER BY CAST(pin AS INTEGER), pin"
    )
    .all() as Employee[];
}

export function getEmployeeByPin(pin: string): Employee | null {
  return (
    (getDb()
      .query("SELECT * FROM employees WHERE pin = ?")
      .get(pin) as Employee | null) ?? null
  );
}

export function getEmployeeById(id: number): Employee | null {
  return (
    (getDb()
      .query("SELECT * FROM employees WHERE id = ?")
      .get(id) as Employee | null) ?? null
  );
}

export function createEmployee(input: EmployeeInput): Employee {
  const pin = String(input.pin).trim();
  if (!pin) throw new Error("PIN is required");
  if (getEmployeeByPin(pin)) throw new Error("PIN already exists");

  const result = getDb()
    .query(
      `INSERT INTO employees (pin, name, password, card, group_id, privilege, tz, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING *`
    )
    .get(
      pin,
      input.name ?? "",
      input.password ?? "",
      input.card ?? "",
      input.group_id ?? 1,
      input.privilege ?? 0,
      input.tz ?? "0000000100000000",
      input.active ?? 1
    ) as Employee;

  logActivity("admin", `Created employee ${pin}`, { pin });
  return result;
}

export function updateEmployee(
  id: number,
  input: Partial<EmployeeInput>
): Employee {
  const existing = getEmployeeById(id);
  if (!existing) throw new Error("Employee not found");

  if (input.pin && input.pin !== existing.pin) {
    if (getEmployeeByPin(input.pin)) throw new Error("PIN already exists");
  }

  const updated = getDb()
    .query(
      `UPDATE employees SET
        pin = ?, name = ?, password = ?, card = ?,
        group_id = ?, privilege = ?, tz = ?, active = ?,
        updated_at = datetime('now')
       WHERE id = ?
       RETURNING *`
    )
    .get(
      input.pin ?? existing.pin,
      input.name ?? existing.name,
      input.password ?? existing.password,
      input.card ?? existing.card,
      input.group_id ?? existing.group_id,
      input.privilege ?? existing.privilege,
      input.tz ?? existing.tz,
      input.active ?? existing.active,
      id
    ) as Employee;

  logActivity("admin", `Updated employee ${updated.pin}`, { id });
  return updated;
}

export function deleteEmployee(id: number): void {
  const existing = getEmployeeById(id);
  if (!existing) throw new Error("Employee not found");
  getDb().query("DELETE FROM employees WHERE id = ?").run(id);
  logActivity("admin", `Deleted employee ${existing.pin}`, { id });
}

export function deleteEmployees(ids: number[]): number {
  const del = getDb().prepare("DELETE FROM employees WHERE id = ?");
  const tx = getDb().transaction((list: number[]) => {
    let n = 0;
    for (const id of list) {
      const r = del.run(id);
      n += r.changes;
    }
    return n;
  });
  const n = tx(ids);
  logActivity("admin", `Bulk deleted ${n} employees`);
  return n;
}

export function clearEmployees(): number {
  const r = getDb().query("DELETE FROM employees").run();
  logActivity("admin", `Cleared all employees (${r.changes})`);
  return r.changes;
}

export function upsertEmployeeByPin(input: EmployeeInput): Employee {
  const existing = getEmployeeByPin(String(input.pin).trim());
  if (existing) {
    return updateEmployee(existing.id, input);
  }
  return createEmployee(input);
}

export function importEmployees(
  rows: EmployeeInput[],
  mode: "upsert" | "replace" = "upsert"
): { imported: number; errors: string[] } {
  const errors: string[] = [];
  let imported = 0;
  if (mode === "replace") clearEmployees();

  const tx = getDb().transaction(() => {
    for (const row of rows) {
      try {
        if (mode === "upsert") upsertEmployeeByPin(row);
        else createEmployee(row);
        imported++;
      } catch (e) {
        errors.push(`${row.pin}: ${(e as Error).message}`);
      }
    }
  });
  tx();
  logActivity("admin", `Imported ${imported} employees`, { errors: errors.length });
  return { imported, errors };
}
