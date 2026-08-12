import { Elysia, t } from "elysia";
import { requireAuth } from "./auth";
import {
  createEmployee,
  deleteEmployee,
  deleteEmployees,
  getEmployeeById,
  listEmployees,
  updateEmployee,
} from "../services/employees";

export const employeeRoutes = new Elysia({ prefix: "/api/employees" })
  .get("/", ({ request, set, query }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    return { items: listEmployees(query.q) };
  })
  .get("/:id", ({ request, set, params }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    const emp = getEmployeeById(Number(params.id));
    if (!emp) {
      set.status = 404;
      return { error: "Not found" };
    }
    return emp;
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
        return createEmployee(body);
      } catch (e) {
        set.status = 400;
        return { error: (e as Error).message };
      }
    },
    {
      body: t.Object({
        pin: t.String(),
        name: t.Optional(t.String()),
        password: t.Optional(t.String()),
        card: t.Optional(t.String()),
        group_id: t.Optional(t.Number()),
        privilege: t.Optional(t.Number()),
        tz: t.Optional(t.String()),
        active: t.Optional(t.Number()),
      }),
    }
  )
  .put(
    "/:id",
    ({ request, set, params, body }) => {
      const auth = requireAuth(request);
      if ("error" in auth) {
        set.status = auth.status;
        return { error: auth.error };
      }
      try {
        return updateEmployee(Number(params.id), body);
      } catch (e) {
        set.status = 400;
        return { error: (e as Error).message };
      }
    },
    {
      body: t.Object({
        pin: t.Optional(t.String()),
        name: t.Optional(t.String()),
        password: t.Optional(t.String()),
        card: t.Optional(t.String()),
        group_id: t.Optional(t.Number()),
        privilege: t.Optional(t.Number()),
        tz: t.Optional(t.String()),
        active: t.Optional(t.Number()),
      }),
    }
  )
  .delete("/:id", ({ request, set, params }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    try {
      deleteEmployee(Number(params.id));
      return { ok: true };
    } catch (e) {
      set.status = 400;
      return { error: (e as Error).message };
    }
  })
  .post(
    "/bulk-delete",
    ({ request, set, body }) => {
      const auth = requireAuth(request);
      if ("error" in auth) {
        set.status = auth.status;
        return { error: auth.error };
      }
      const n = deleteEmployees(body.ids);
      return { deleted: n };
    },
    { body: t.Object({ ids: t.Array(t.Number()) }) }
  );
