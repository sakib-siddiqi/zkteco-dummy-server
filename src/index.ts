import { Elysia } from "elysia";
import { existsSync, readFileSync } from "node:fs";
import { join, normalize } from "node:path";
import { initDb } from "./db";
import { authRoutes, setupRoutes } from "./routes/auth";
import { employeeRoutes } from "./routes/employees";
import { attendanceRoutes } from "./routes/attendance";
import { deviceRoutes } from "./routes/devices";
import { settingsRoutes } from "./routes/settings";
import { logsRoutes } from "./routes/logs";
import { importExportRoutes } from "./routes/import-export";
import { admsRoutes } from "./adms/routes";
import { startPullServer } from "./pull/server";

initDb();

const HTTP_PORT = Number(process.env.HTTP_PORT || 8080);
const PULL_PORT = Number(process.env.PULL_PORT || 4370);
const publicDir = join(process.cwd(), "public");
const indexHtmlPath = join(publicDir, "index.html");
const hasUi = existsSync(indexHtmlPath);

const SPA_PATHS = new Set([
  "/",
  "/setup",
  "/login",
  "/employees",
  "/attendance",
  "/attendance/submit",
  "/devices",
  "/import-export",
  "/logs",
  "/settings",
  "/account",
]);

function contentType(filePath: string): string {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".js")) return "application/javascript; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".svg")) return "image/svg+xml";
  if (filePath.endsWith(".json")) return "application/json";
  if (filePath.endsWith(".png")) return "image/png";
  if (filePath.endsWith(".ico")) return "image/x-icon";
  if (filePath.endsWith(".woff2")) return "font/woff2";
  return "application/octet-stream";
}

function serveIndex() {
  return new Response(readFileSync(indexHtmlPath), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

const app = new Elysia()
  .use(setupRoutes)
  .use(authRoutes)
  .use(employeeRoutes)
  .use(attendanceRoutes)
  .use(deviceRoutes)
  .use(settingsRoutes)
  .use(logsRoutes)
  .use(importExportRoutes)
  .use(admsRoutes)
  .get("/api/health", () => ({
    ok: true,
    service: "zkteco-dummy-server",
    http_port: HTTP_PORT,
    pull_port: PULL_PORT,
  }))
  .get("/*", ({ request }) => {
    const url = new URL(request.url);
    const pathname = decodeURIComponent(url.pathname);

    if (!hasUi) {
      if (pathname === "/") {
        return {
          message:
            "ZKTeco Dummy Server API is running. Build the admin UI with: bun install --cwd web && bun run build:web",
        };
      }
      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (SPA_PATHS.has(pathname) || !pathname.includes(".")) {
      return serveIndex();
    }

    const rel = normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, "");
    const filePath = join(publicDir, rel);
    if (!filePath.startsWith(publicDir) || !existsSync(filePath)) {
      return serveIndex();
    }

    const body = readFileSync(filePath);
    return new Response(body, {
      headers: { "Content-Type": contentType(filePath) },
    });
  });

app.listen({
  port: HTTP_PORT,
  hostname: "0.0.0.0",
});

startPullServer(PULL_PORT);

console.log(
  `🦊 HTTP (UI + API + ADMS) at http://localhost:${HTTP_PORT}`
);
console.log(`   ADMS base: http://localhost:${HTTP_PORT}/iclock`);
console.log(`   Admin UI:  http://localhost:${HTTP_PORT}/`);
