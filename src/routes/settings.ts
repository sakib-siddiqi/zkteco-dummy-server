import { Elysia, t } from "elysia";
import { requireAuth } from "./auth";
import { getAllSettings, setSetting } from "../db";
import { logActivity } from "../services/activity-log";

const EDITABLE = new Set([
  "device_sn",
  "device_name",
  "timezone",
  "firmware",
  "pull_password",
  "ErrorDelay",
  "Delay",
  "TransTimes",
  "TransInterval",
  "TransFlag",
  "Realtime",
  "Encrypt",
]);

export const settingsRoutes = new Elysia({ prefix: "/api/settings" })
  .get("/", ({ request, set }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    const all = getAllSettings();
    return {
      settings: all,
      runtime: {
        http_port: process.env.HTTP_PORT || all.http_port || "8080",
        pull_port: process.env.PULL_PORT || all.pull_port || "4370",
        note: "Changing HTTP/PULL ports requires restart / env vars.",
      },
    };
  })
  .put(
    "/",
    ({ request, set, body }) => {
      const auth = requireAuth(request);
      if ("error" in auth) {
        set.status = auth.status;
        return { error: auth.error };
      }
      for (const [key, value] of Object.entries(body.settings)) {
        if (!EDITABLE.has(key)) continue;
        setSetting(key, String(value));
      }
      logActivity("admin", "Updated device settings");
      return { ok: true, settings: getAllSettings() };
    },
    {
      body: t.Object({
        settings: t.Record(t.String(), t.String()),
      }),
    }
  );
