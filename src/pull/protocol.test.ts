import { describe, expect, test } from "bun:test";
import { encodeUser, decodeUser, makePacket, parsePacket, CMD } from "./protocol";
import { parseAttLog } from "../adms/parse";
import { initDb, getDb } from "../db";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

describe("zk protocol", () => {
  test("make/parse packet roundtrip", () => {
    const pkt = makePacket(CMD.CONNECT, 42, 1, Buffer.from("hi"));
    const parsed = parsePacket(pkt);
    expect(parsed).not.toBeNull();
    expect(parsed!.command).toBe(CMD.CONNECT);
    expect(parsed!.sessionId).toBe(42);
    expect(parsed!.payload.toString()).toBe("hi");
  });

  test("user encode/decode", () => {
    const buf = encodeUser({
      pin: "12",
      privilege: 0,
      password: "1234",
      name: "Alice",
      card: "99",
      group_id: 1,
      tz: "",
    });
    const u = decodeUser(buf);
    expect(u?.name).toBe("Alice");
    expect(u?.pin).toBe("12");
  });
});

describe("adms parse with db", () => {
  test("attlog parse inserts rows", () => {
    const dir = join(process.cwd(), "data", "test-tmp");
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    process.env.DATA_DIR = dir;
    initDb();
    const n = parseAttLog("7\t2026-01-01 08:00:00\t0\t1\t0\n", "SNTEST");
    expect(n).toBe(1);
    const row = getDb()
      .query("SELECT pin FROM attendance_logs WHERE pin = '7'")
      .get() as { pin: string };
    expect(row.pin).toBe("7");
    rmSync(dir, { recursive: true, force: true });
  });
});
