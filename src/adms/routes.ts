import { Elysia } from "elysia";
import { buildPushOptions, parseAttLog, parseOperLog } from "./parse";
import {
  completeCommand,
  dequeueCommand,
  touchDevice,
} from "../services/device-state";
import { logActivity } from "../services/activity-log";
import { getSetting, setSetting } from "../db";

function plain(text: string) {
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

function snFrom(url: URL): string {
  return (
    url.searchParams.get("SN") ||
    url.searchParams.get("sn") ||
    getSetting("device_sn", "ZKMOCK001")
  );
}

export const admsRoutes = new Elysia({ prefix: "/iclock" })
  .get("/cdata", ({ request }) => {
    const url = new URL(request.url);
    const sn = snFrom(url);
    touchDevice(sn);
    logActivity("adms", `GET /iclock/cdata from ${sn}`, {
      query: Object.fromEntries(url.searchParams),
    });

    if (url.searchParams.get("options") === "all") {
      return plain(buildPushOptions(sn));
    }

    if (url.searchParams.get("type") === "time") {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      return plain(`DateTime=${stamp}`);
    }

    return plain("OK");
  })
  .post("/cdata", async ({ request }) => {
    const url = new URL(request.url);
    const sn = snFrom(url);
    const table = (url.searchParams.get("table") || "").toUpperCase();
    const body = await request.text();
    touchDevice(sn);
    logActivity("adms", `POST /iclock/cdata table=${table || "-"} from ${sn}`, {
      bytes: body.length,
    });

    if (table === "ATTLOG") {
      const n = parseAttLog(body, sn);
      return plain(`OK\nStamp=${getSetting("AttLogStamp", "0")}`);
    }
    if (table === "OPERLOG") {
      parseOperLog(body, sn);
      return plain(`OK\nStamp=${getSetting("OpLogStamp", "0")}`);
    }
    if (table === "ATTPHOTO") {
      setSetting("AttPhotoStamp", String(Date.now()));
      return plain("OK");
    }

    // Device info key=value lines
    if (body.includes("=") && !table) {
      const info: Record<string, string> = {};
      for (const line of body.split(/[,\r\n]+/)) {
        const eq = line.indexOf("=");
        if (eq === -1) continue;
        info[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
      }
      touchDevice(sn, info, info.DeviceName);
    }

    return plain("OK");
  })
  .get("/getrequest", ({ request }) => {
    const url = new URL(request.url);
    const sn = snFrom(url);
    touchDevice(sn);
    const cmd = dequeueCommand(sn);
    if (!cmd) {
      return plain("OK");
    }
    logActivity("adms", `Sent command ${cmd.id} to ${sn}`);
    return plain(`C:${cmd.id}:${cmd.command}`);
  })
  .post("/devicecmd", async ({ request }) => {
    const url = new URL(request.url);
    const sn = snFrom(url);
    const body = await request.text();
    touchDevice(sn);

    // ID=...&Return=...&CMD=...
    const params = new URLSearchParams(body.includes("=") ? body : "");
    for (const [k, v] of url.searchParams) params.set(k, v);

    const id = Number(params.get("ID") || params.get("id") || 0);
    const ret = params.get("Return") || params.get("return") || "";
    const cmd = params.get("CMD") || params.get("cmd") || body;

    if (id) completeCommand(sn, id, cmd, ret);
    else logActivity("adms", `devicecmd from ${sn}: ${body.slice(0, 200)}`);

    return plain("OK");
  })
  .all("/registry", async ({ request }) => {
    const url = new URL(request.url);
    const sn = snFrom(url);
    let body = "";
    if (request.method === "POST") body = await request.text();
    const info: Record<string, string> = {};
    const raw = body || url.searchParams.toString();
    for (const part of raw.split(/[,&\r\n]+/)) {
      const eq = part.indexOf("=");
      if (eq === -1) continue;
      info[decodeURIComponent(part.slice(0, eq).trim())] = decodeURIComponent(
        part.slice(eq + 1).trim()
      );
    }
    touchDevice(sn, info);
    logActivity("adms", `Registry from ${sn}`);
    return plain("RegistryCode=123456");
  })
  .get("/inspect", () => {
    return {
      server: "zkteco-dummy-server",
      device_sn: getSetting("device_sn"),
    };
  });
