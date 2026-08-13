/**
 * ZKTeco / BioTime verify modes and punch statuses.
 * Values match ADMS ATTLOG and Pull SDK attendance records.
 */

export type VerifyGroup = "biometric" | "credential" | "other" | "combo";

export type VerifyMode = {
  id: number;
  name: string;
  group: VerifyGroup;
};

export type PunchStatus = {
  id: number;
  name: string;
};

export const PUNCH_STATUSES: PunchStatus[] = [
  { id: 0, name: "Check-In" },
  { id: 1, name: "Check-Out" },
  { id: 2, name: "Break-Out" },
  { id: 3, name: "Break-In" },
  { id: 4, name: "OT-In" },
  { id: 5, name: "OT-Out" },
];

export const VERIFY_MODES: VerifyMode[] = [
  { id: 0, name: "Password", group: "credential" },
  { id: 1, name: "Fingerprint", group: "biometric" },
  { id: 2, name: "Card", group: "credential" },
  { id: 3, name: "Password + Fingerprint", group: "combo" },
  { id: 4, name: "Password + Card", group: "combo" },
  { id: 5, name: "Fingerprint + Card", group: "combo" },
  { id: 6, name: "Password + Fingerprint + Card", group: "combo" },
  { id: 7, name: "Photo", group: "biometric" },
  { id: 8, name: "Fingerprint + Photo", group: "combo" },
  { id: 9, name: "Password + Photo", group: "combo" },
  { id: 10, name: "Fingerprint + Password + Photo", group: "combo" },
  { id: 11, name: "Card + Photo", group: "combo" },
  { id: 12, name: "Fingerprint + Card + Photo", group: "combo" },
  { id: 13, name: "Password + Card + Photo", group: "combo" },
  { id: 14, name: "Fingerprint + Password + Card + Photo", group: "combo" },
  { id: 15, name: "Face", group: "biometric" },
  { id: 16, name: "Face + Fingerprint", group: "combo" },
  { id: 17, name: "Face + Password", group: "combo" },
  { id: 18, name: "Face + Card", group: "combo" },
  { id: 19, name: "Face + Fingerprint + Password", group: "combo" },
  { id: 20, name: "Face + Fingerprint + Card", group: "combo" },
  { id: 21, name: "Face + Password + Card", group: "combo" },
  { id: 22, name: "Face + Fingerprint + Password + Card", group: "combo" },
  { id: 23, name: "Palm", group: "biometric" },
  { id: 24, name: "Palm + Fingerprint", group: "combo" },
  { id: 25, name: "Palm + Password", group: "combo" },
  { id: 26, name: "Palm + Card", group: "combo" },
  { id: 27, name: "Palm + Face", group: "combo" },
  { id: 101, name: "GPS / Mobile", group: "other" },
  { id: 102, name: "QR Code", group: "other" },
  { id: 103, name: "Iris", group: "biometric" },
  { id: 104, name: "Finger Vein", group: "biometric" },
  { id: 105, name: "Voice", group: "other" },
  { id: 200, name: "Other", group: "other" },
];

const verifyById = new Map(VERIFY_MODES.map((m) => [m.id, m]));
const statusById = new Map(PUNCH_STATUSES.map((s) => [s.id, s]));

export function getVerifyMode(id: number): VerifyMode | undefined {
  return verifyById.get(id);
}

export function getPunchStatus(id: number): PunchStatus | undefined {
  return statusById.get(id);
}

export function verifyModeName(id: number): string {
  return getVerifyMode(id)?.name ?? `Unknown (${id})`;
}

export function punchStatusName(id: number): string {
  return getPunchStatus(id)?.name ?? `Unknown (${id})`;
}

export function isKnownVerifyMode(id: number): boolean {
  return verifyById.has(id);
}

export function isKnownPunchStatus(id: number): boolean {
  return statusById.has(id);
}

export function attendanceMeta() {
  return {
    verify_modes: VERIFY_MODES,
    punch_statuses: PUNCH_STATUSES,
  };
}
