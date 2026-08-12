/**
 * ZKTeco standalone TCP protocol (port 4370) — practical subset.
 * Packet layout (little-endian):
 *   start(2)=0x5050, cmd(2), payload_size? varies by firmware —
 * Common pyzk / zklib layout:
 *   ushort start = 0x50 0x50
 *   ushort command
 *   ushort checksum
 *   ushort session_id
 *   ushort reply_id
 *   payload...
 *
 * Checksum: sum of words over packet fields (command..payload) & 0xFFFF
 */

export const CMD = {
  CONNECT: 1000,
  EXIT: 1001,
  ENABLEDEVICE: 1002,
  DISABLEDEVICE: 1003,
  ACK_OK: 2000,
  ACK_ERROR: 2001,
  ACK_DATA: 2002,
  ACK_UNAUTH: 2005,
  PREPARE_DATA: 1500,
  DATA: 1501,
  FREE_DATA: 1502,
  USER_WRQ: 8,
  USERTEMP_RRQ: 9,
  USERTEMP_WR: 10,
  OPTIONS_RRQ: 11,
  OPTIONS_WRQ: 12,
  ATTLOG_RRQ: 13,
  CLEAR_DATA: 14,
  CLEAR_ATTLOG: 15,
  DELETE_USER: 18,
  CLEAR_ADMIN: 20,
  GET_TIME: 201,
  SET_TIME: 202,
  DEVICE: 11,
} as const;

export type ZkPacket = {
  command: number;
  checksum: number;
  sessionId: number;
  replyId: number;
  payload: Buffer;
};

export function makePacket(
  command: number,
  sessionId: number,
  replyId: number,
  payload: Buffer = Buffer.alloc(0)
): Buffer {
  const body = Buffer.alloc(8 + payload.length);
  body.writeUInt16LE(command, 0);
  body.writeUInt16LE(0, 2);
  body.writeUInt16LE(sessionId, 4);
  body.writeUInt16LE(replyId, 6);
  if (payload.length) payload.copy(body, 8);

  const checksum = computePyzkChecksum(body);
  body.writeUInt16LE(checksum, 2);

  const out = Buffer.alloc(2 + body.length);
  out.writeUInt16LE(0x5050, 0);
  body.copy(out, 2);
  return out;
}

export function zkChecksum(buf: Buffer): number {
  return computePyzkChecksum(buf);
}

function computePyzkChecksum(buf: Buffer): number {
  let checksum = 0;
  for (let i = 0; i < buf.length; i += 2) {
    if (i + 1 < buf.length) checksum += buf[i] | (buf[i + 1] << 8);
    else checksum += buf[i];
  }
  while (checksum > 0xffff) {
    checksum = (checksum & 0xffff) + (checksum >> 16);
  }
  return (~checksum) & 0xffff;
}

export function parsePacket(buf: Buffer): ZkPacket | null {
  if (buf.length < 10) return null;
  const start = buf.readUInt16LE(0);
  if (start !== 0x5050) return null;
  return {
    command: buf.readUInt16LE(2),
    checksum: buf.readUInt16LE(4),
    sessionId: buf.readUInt16LE(6),
    replyId: buf.readUInt16LE(8),
    payload: buf.subarray(10),
  };
}

/** Encode user for CMD_DATA / USER records (28+ byte TFT style abbreviated). */
export function encodeUser(u: {
  pin: string;
  privilege: number;
  password: string;
  name: string;
  card: string;
  group_id: number;
  tz: string;
}): Buffer {
  // Common 72-byte user structure used by many libs
  const buf = Buffer.alloc(72);
  const uid = Number(u.pin) || 0;
  buf.writeUInt16LE(uid & 0xffff, 0);
  buf[2] = u.privilege & 0xff;
  Buffer.from(String(u.password).slice(0, 8)).copy(buf, 3);
  Buffer.from(String(u.name).slice(0, 24)).copy(buf, 11);
  const card = Number(u.card) || 0;
  buf.writeUInt32LE(card >>> 0, 35);
  buf[39] = u.group_id & 0xff;
  // timezone bits etc left 0
  Buffer.from(String(u.pin).slice(0, 9)).copy(buf, 48);
  return buf;
}

export function decodeUser(buf: Buffer): {
  pin: string;
  privilege: number;
  password: string;
  name: string;
  card: string;
  group_id: number;
} | null {
  if (buf.length < 28) return null;
  const uid = buf.readUInt16LE(0);
  const privilege = buf[2];
  const password = buf.toString("utf8", 3, 11).replace(/\0/g, "");
  const name = buf.toString("utf8", 11, 35).replace(/\0/g, "");
  const card = String(buf.readUInt32LE(35));
  const group_id = buf[39] || 1;
  let pin = buf.length >= 57 ? buf.toString("utf8", 48, 57).replace(/\0/g, "") : "";
  if (!pin) pin = String(uid);
  return { pin, privilege, password, name, card: card === "0" ? "" : card, group_id };
}

export function encodeAttendance(a: {
  pin: string;
  punched_at: string;
  status: number;
  verify_mode: number;
}): Buffer {
  // 40-byte attendance record common layout
  const buf = Buffer.alloc(40);
  const uid = Number(a.pin) || 0;
  buf.writeUInt16LE(uid & 0xffff, 0);
  Buffer.from(String(a.pin).slice(0, 9)).copy(buf, 2);
  // time as ZK time integer at offset 27 (seconds since 2000-01-01)
  const zkTime = toZkTime(a.punched_at);
  buf.writeUInt32LE(zkTime, 27);
  buf[31] = a.status & 0xff;
  buf[32] = a.verify_mode & 0xff;
  return buf;
}

export function toZkTime(isoLike: string): number {
  const d = new Date(isoLike.replace(" ", "T") + (isoLike.includes("Z") ? "" : "Z"));
  const base = Date.UTC(2000, 0, 1, 0, 0, 0);
  const t = Math.floor((d.getTime() - base) / 1000);
  return t < 0 ? 0 : t;
}

export function fromZkTime(sec: number): string {
  const base = Date.UTC(2000, 0, 1, 0, 0, 0);
  const d = new Date(base + sec * 1000);
  return d.toISOString().replace("T", " ").slice(0, 19);
}

export function encodeDeviceTime(date = new Date()): Buffer {
  const buf = Buffer.alloc(4);
  buf.writeUInt32LE(toZkTime(date.toISOString()), 0);
  return buf;
}
