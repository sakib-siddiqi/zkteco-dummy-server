import { Elysia, t } from "elysia";
import { requireAuth } from "./auth";
import {
  deleteDevice,
  enqueueCommand,
  listCommands,
  listDevices,
  virtualDeviceSummary,
} from "../services/device-state";

export const deviceRoutes = new Elysia({ prefix: "/api/devices" })
  .get("/", ({ request, set }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    return {
      virtual: virtualDeviceSummary(),
      devices: listDevices(),
    };
  })
  .delete("/:sn", ({ request, set, params }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    deleteDevice(params.sn);
    return { ok: true };
  })
  .get("/commands", ({ request, set, query }) => {
    const auth = requireAuth(request);
    if ("error" in auth) {
      set.status = auth.status;
      return { error: auth.error };
    }
    return { items: listCommands(query.sn) };
  })
  .post(
    "/:sn/commands",
    ({ request, set, params, body }) => {
      const auth = requireAuth(request);
      if ("error" in auth) {
        set.status = auth.status;
        return { error: auth.error };
      }
      if (!body.command?.trim()) {
        set.status = 400;
        return { error: "Command required" };
      }
      const id = enqueueCommand(params.sn, body.command.trim());
      return { id };
    },
    {
      body: t.Object({
        command: t.String(),
      }),
    }
  );
