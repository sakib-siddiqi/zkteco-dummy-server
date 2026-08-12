import { Elysia, t } from "elysia";
import {
  changePassword,
  clearSessionCookieHeader,
  cookieName,
  createAdmin,
  createSession,
  destroySession,
  getAdminFromSession,
  hasAdmin,
  parseSessionCookie,
  sessionCookieHeader,
  verifyAdmin,
} from "../auth/session";
import { logActivity } from "../services/activity-log";

export const setupRoutes = new Elysia({ prefix: "/api" })
  .get("/setup/status", () => ({ configured: hasAdmin() }))
  .post(
    "/setup",
    async ({ body, set }) => {
      if (hasAdmin()) {
        set.status = 400;
        return { error: "Admin already configured" };
      }
      if (!body.username?.trim() || !body.password || body.password.length < 4) {
        set.status = 400;
        return { error: "Username and password (min 4 chars) required" };
      }
      const admin = await createAdmin(body.username.trim(), body.password);
      const sid = createSession(admin.id);
      set.headers["Set-Cookie"] = sessionCookieHeader(sid);
      logActivity("admin", `Initial admin created: ${admin.username}`);
      return { ok: true, user: { id: admin.id, username: admin.username } };
    },
    {
      body: t.Object({
        username: t.String(),
        password: t.String(),
      }),
    }
  );

export const authRoutes = new Elysia({ prefix: "/api" })
  .post(
    "/login",
    async ({ body, set }) => {
      if (!hasAdmin()) {
        set.status = 400;
        return { error: "Setup required", setup: true };
      }
      const admin = await verifyAdmin(body.username, body.password);
      if (!admin) {
        set.status = 401;
        return { error: "Invalid credentials" };
      }
      const sid = createSession(admin.id);
      set.headers["Set-Cookie"] = sessionCookieHeader(sid);
      logActivity("admin", `Login: ${admin.username}`);
      return { ok: true, user: { id: admin.id, username: admin.username } };
    },
    {
      body: t.Object({
        username: t.String(),
        password: t.String(),
      }),
    }
  )
  .post("/logout", ({ request, set }) => {
    const sid = parseSessionCookie(request.headers.get("cookie"));
    if (sid) destroySession(sid);
    set.headers["Set-Cookie"] = clearSessionCookieHeader();
    return { ok: true };
  })
  .get("/me", ({ request, set }) => {
    const sid = parseSessionCookie(request.headers.get("cookie"));
    const admin = getAdminFromSession(sid);
    if (!admin) {
      set.status = 401;
      return { error: "Unauthorized" };
    }
    return { user: admin, configured: true };
  })
  .post(
    "/account/password",
    async ({ request, body, set }) => {
      const sid = parseSessionCookie(request.headers.get("cookie"));
      const admin = getAdminFromSession(sid);
      if (!admin) {
        set.status = 401;
        return { error: "Unauthorized" };
      }
      try {
        await changePassword(admin.id, body.currentPassword, body.newPassword);
        logActivity("admin", `Password changed for ${admin.username}`);
        return { ok: true };
      } catch (e) {
        set.status = 400;
        return { error: (e as Error).message };
      }
    },
    {
      body: t.Object({
        currentPassword: t.String(),
        newPassword: t.String({ minLength: 4 }),
      }),
    }
  );

export function requireAuth(request: Request): {
  admin: NonNullable<ReturnType<typeof getAdminFromSession>>;
} | { error: string; status: number } {
  const sid = parseSessionCookie(request.headers.get("cookie"));
  const admin = getAdminFromSession(sid);
  if (!admin) return { error: "Unauthorized", status: 401 };
  return { admin };
}

export { cookieName };
