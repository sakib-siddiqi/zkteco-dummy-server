import { Elysia } from "elysia";
import { requireAuth } from "./auth";
import { listActivity } from "../services/activity-log";
import { attendanceCount, countToday } from "../services/attendance";
import { listEmployees } from "../services/employees";
import { listDevices, virtualDeviceSummary } from "../services/device-state";
import { getSetting } from "../db";

export const logsRoutes = new Elysia({ prefix: "/api" })
  .get("/logs", ({ request, set, query }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    return listActivity({
      category: query.category,
      limit: query.limit ? Number(query.limit) : 100,
      offset: query.offset ? Number(query.offset) : 0,
    });
  })
  .get("/dashboard", ({ request, set }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    const devices = listDevices();
    const recent = listActivity({ limit: 10 });
    return {
      virtual: virtualDeviceSummary(),
      stats: {
        employees: listEmployees().length,
        attendance_total: attendanceCount(),
        attendance_today: countToday(),
        devices_online: devices.filter((d) => d.online).length,
        devices_total: devices.length,
      },
      devices,
      recent_activity: recent.items,
      ports: {
        http: process.env.HTTP_PORT || getSetting("http_port", "8080"),
        pull: process.env.PULL_PORT || getSetting("pull_port", "4370"),
      },
    };
  });
