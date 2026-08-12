import { getDb } from "../db";

const SESSION_TTL_HOURS = 24 * 7;
const COOKIE_NAME = "zk_session";

export type AdminUser = {
  id: number;
  username: string;
  created_at: string;
};

export function cookieName(): string {
  return COOKIE_NAME;
}

export function hasAdmin(): boolean {
  const row = getDb()
    .query("SELECT COUNT(*) as c FROM admin_users")
    .get() as { c: number };
  return row.c > 0;
}

export async function createAdmin(
  username: string,
  password: string
): Promise<AdminUser> {
  if (hasAdmin()) throw new Error("Admin already configured");
  const password_hash = await Bun.password.hash(password, {
    algorithm: "bcrypt",
    cost: 10,
  });
  const result = getDb()
    .query(
      "INSERT INTO admin_users (username, password_hash) VALUES (?, ?) RETURNING id, username, created_at"
    )
    .get(username, password_hash) as AdminUser;
  return result;
}

export async function verifyAdmin(
  username: string,
  password: string
): Promise<AdminUser | null> {
  const row = getDb()
    .query(
      "SELECT id, username, password_hash, created_at FROM admin_users WHERE username = ?"
    )
    .get(username) as
    | (AdminUser & { password_hash: string })
    | null;
  if (!row) return null;
  const ok = await Bun.password.verify(password, row.password_hash);
  if (!ok) return null;
  return { id: row.id, username: row.username, created_at: row.created_at };
}

export function createSession(adminId: number): string {
  const id = crypto.randomUUID();
  const expires = new Date(
    Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000
  ).toISOString();
  getDb()
    .query(
      "INSERT INTO sessions (id, admin_id, expires_at) VALUES (?, ?, ?)"
    )
    .run(id, adminId, expires);
  return id;
}

export function destroySession(sessionId: string): void {
  getDb().query("DELETE FROM sessions WHERE id = ?").run(sessionId);
}

export function getAdminFromSession(sessionId: string | undefined): AdminUser | null {
  if (!sessionId) return null;
  const row = getDb()
    .query(
      `SELECT a.id, a.username, a.created_at, s.expires_at
       FROM sessions s
       JOIN admin_users a ON a.id = s.admin_id
       WHERE s.id = ?`
    )
    .get(sessionId) as
    | (AdminUser & { expires_at: string })
    | null;
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    destroySession(sessionId);
    return null;
  }
  return { id: row.id, username: row.username, created_at: row.created_at };
}

export async function changePassword(
  adminId: number,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const row = getDb()
    .query("SELECT password_hash FROM admin_users WHERE id = ?")
    .get(adminId) as { password_hash: string } | null;
  if (!row) throw new Error("Admin not found");
  const ok = await Bun.password.verify(currentPassword, row.password_hash);
  if (!ok) throw new Error("Current password is incorrect");
  const password_hash = await Bun.password.hash(newPassword, {
    algorithm: "bcrypt",
    cost: 10,
  });
  getDb()
    .query("UPDATE admin_users SET password_hash = ? WHERE id = ?")
    .run(password_hash, adminId);
}

export function parseSessionCookie(cookieHeader: string | null): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(";").map((p) => p.trim());
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const name = part.slice(0, eq);
    if (name === COOKIE_NAME) return decodeURIComponent(part.slice(eq + 1));
  }
  return undefined;
}

export function sessionCookieHeader(sessionId: string, maxAgeSec = SESSION_TTL_HOURS * 3600): string {
  return `${COOKIE_NAME}=${encodeURIComponent(sessionId)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

export function clearSessionCookieHeader(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
