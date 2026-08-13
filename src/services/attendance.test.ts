import { describe, expect, test, beforeAll, afterAll } from "bun:test";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { initDb } from "../db";
import { createEmployee, updateEmployee } from "./employees";
import {
  listAttendance,
  submitEmployeeAttendance,
} from "./attendance";
import {
  VERIFY_MODES,
  isKnownVerifyMode,
  verifyModeName,
  punchStatusName,
} from "./attendance-types";

const dir = join(process.cwd(), "data", "test-attendance-submit");

beforeAll(() => {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  process.env.DATA_DIR = dir;
  initDb();
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("attendance types", () => {
  test("covers core biometric and credential methods", () => {
    const names = VERIFY_MODES.map((m) => m.name);
    for (const needed of [
      "Fingerprint",
      "Face",
      "Card",
      "Password",
      "Palm",
      "Photo",
      "Iris",
      "Finger Vein",
      "QR Code",
      "GPS / Mobile",
    ]) {
      expect(names).toContain(needed);
    }
    expect(isKnownVerifyMode(1)).toBe(true);
    expect(isKnownVerifyMode(15)).toBe(true);
    expect(isKnownVerifyMode(999)).toBe(false);
    expect(verifyModeName(15)).toBe("Face");
    expect(punchStatusName(0)).toBe("Check-In");
    expect(punchStatusName(1)).toBe("Check-Out");
  });
});

describe("submit employee attendance", () => {
  test("records every primary verify mode for an employee", () => {
    const emp = createEmployee({ pin: "42", name: "Ada" });
    const primary = VERIFY_MODES.filter((m) => m.group !== "combo");
    for (const mode of primary) {
      const row = submitEmployeeAttendance({
        pin: emp.pin,
        verify_mode: mode.id,
        status: 0,
      });
      expect(row.pin).toBe("42");
      expect(row.verify_mode).toBe(mode.id);
      expect(row.source).toBe("manual");
    }
    const { items, total } = listAttendance({ pin: "42", limit: 500 });
    expect(total).toBe(primary.length);
    expect(items.every((i) => i.pin === "42")).toBe(true);
  });

  test("rejects unknown employee, inactive employee, and unknown type", () => {
    createEmployee({ pin: "7", name: "Grace" });
    expect(() =>
      submitEmployeeAttendance({ pin: "missing", verify_mode: 1 })
    ).toThrow("Employee not found");

    const inactive = createEmployee({ pin: "8", name: "Off", active: 0 });
    expect(() =>
      submitEmployeeAttendance({ pin: inactive.pin, verify_mode: 1 })
    ).toThrow("Employee is inactive");

    expect(() =>
      submitEmployeeAttendance({ pin: "7", verify_mode: 999 })
    ).toThrow("Unknown attendance type");

    expect(() =>
      submitEmployeeAttendance({ pin: "7", verify_mode: 1, status: 9 })
    ).toThrow("Unknown punch status");
  });

  test("filters by verify mode and punch status", () => {
    createEmployee({ pin: "99", name: "Filter" });
    submitEmployeeAttendance({ pin: "99", verify_mode: 15, status: 0 });
    submitEmployeeAttendance({ pin: "99", verify_mode: 1, status: 1 });
    const faces = listAttendance({ pin: "99", verify_mode: 15 });
    expect(faces.total).toBe(1);
    expect(faces.items[0].verify_mode).toBe(15);
    const outs = listAttendance({ pin: "99", status: 1 });
    expect(outs.total).toBe(1);
    expect(outs.items[0].status).toBe(1);
  });

  test("reactivated employee can punch again", () => {
    const emp = createEmployee({ pin: "11", name: "Back", active: 0 });
    expect(() =>
      submitEmployeeAttendance({ pin: emp.pin, verify_mode: 2 })
    ).toThrow("Employee is inactive");
    updateEmployee(emp.id, { active: 1 });
    const row = submitEmployeeAttendance({
      pin: emp.pin,
      verify_mode: 2,
      status: 1,
    });
    expect(row.verify_mode).toBe(2);
    expect(row.status).toBe(1);
  });
});
