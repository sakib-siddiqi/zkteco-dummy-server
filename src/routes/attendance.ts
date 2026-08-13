import { Elysia, t } from "elysia";
import { requireAuth } from "./auth";
import {
  addAttendance,
  clearAttendance,
  listAttendance,
  submitEmployeeAttendance,
} from "../services/attendance";
import { attendanceMeta } from "../services/attendance-types";

export const attendanceRoutes = new Elysia({ prefix: "/api/attendance" })
  .get("/meta", ({ request, set }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    return attendanceMeta();
  })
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
      verify_mode:
        query.verify_mode !== undefined && query.verify_mode !== ""
          ? Number(query.verify_mode)
          : undefined,
      status:
        query.status !== undefined && query.status !== ""
          ? Number(query.status)
          : undefined,
      limit: query.limit ? Number(query.limit) : 200,
      offset: query.offset ? Number(query.offset) : 0,
    });
  })
  .post(
    "/",
    ({ request, set, body }) => {
      const auth = requireAuth(request);
      if ("error" in auth) {
        set.status = auth.status;
        return { error: auth.error };
      }
      try {
        return submitEmployeeAttendance(body);
      } catch (e) {
        set.status = 400;
        return { error: (e as Error).message };
      }
    },
    {
      body: t.Object({
        pin: t.String(),
        verify_mode: t.Number(),
        punched_at: t.Optional(t.String()),
        status: t.Optional(t.Number()),
        workcode: t.Optional(t.Number()),
        device_sn: t.Optional(t.String()),
      }),
    }
  )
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
