import { Elysia, t } from "elysia";
import { requireAuth } from "./auth";
import {
  addAttendance,
  clearAttendance,
  listAttendance,
} from "../services/attendance";

export const attendanceRoutes = new Elysia({ prefix: "/api/attendance" })
  .get("/", ({ request, set, query }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    return listAttendance({
      pin: query.pin,
      device_sn: query.device_sn,
      from: query.from,
      to: query.to,
      limit: query.limit ? Number(query.limit) : 200,
      offset: query.offset ? Number(query.offset) : 0,
    });
  })
  .post(
    "/simulate",
    ({ request, set, body }) => {
      const auth = requireAuth(request);
      if ("error" in auth) {
        set.status = auth.status;
        return { error: auth.error };
      }
      return addAttendance({
        pin: body.pin,
        punched_at: body.punched_at,
        status: body.status,
        verify_mode: body.verify_mode,
        workcode: body.workcode,
        device_sn: body.device_sn,
        source: "simulate",
      });
    },
    {
      body: t.Object({
        pin: t.String(),
        punched_at: t.Optional(t.String()),
        status: t.Optional(t.Number()),
        verify_mode: t.Optional(t.Number()),
        workcode: t.Optional(t.Number()),
        device_sn: t.Optional(t.String()),
      }),
    }
  )
  .delete("/", ({ request, set, query }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    const n = clearAttendance({ before: query.before });
    return { deleted: n };
  });
