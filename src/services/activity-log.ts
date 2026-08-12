import { getDb } from "../db";

export function logActivity(
  category: string,
  message: string,
  meta?: Record<string, unknown>
): void {
  getDb()
    .query(
      "INSERT INTO activity_logs (category, message, meta) VALUES (?, ?, ?)"
    )
    .run(category, message, meta ? JSON.stringify(meta) : null);

  // Keep last 5000 rows
  getDb()
    .query(
      `DELETE FROM activity_logs WHERE id NOT IN (
        SELECT id FROM activity_logs ORDER BY id DESC LIMIT 5000
      )`
    )
    .run();
}

export type ActivityLog = {
  id: number;
  category: string;
  message: string;
  meta: string | null;
  created_at: string;
};

export function listActivity(opts: {
  limit?: number;
  category?: string;
  offset?: number;
}): { items: ActivityLog[]; total: number } {
  const limit = opts.limit ?? 100;
  const offset = opts.offset ?? 0;
  const params: (string | number)[] = [];
  let where = "";
  if (opts.category) {
    where = "WHERE category = ?";
    params.push(opts.category);
  }
  const total = (
    getDb()
      .query(`SELECT COUNT(*) as c FROM activity_logs ${where}`)
      .get(...params) as { c: number }
  ).c;
  const items = getDb()
    .query(
      `SELECT id, category, message, meta, created_at
       FROM activity_logs ${where}
       ORDER BY id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as ActivityLog[];
  return { items, total };
}
