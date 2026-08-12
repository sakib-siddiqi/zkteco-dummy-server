import {
  CMD,
  encodeAttendance,
  encodeDeviceTime,
  encodeUser,
  fromZkTime,
  makePacket,
  parsePacket,
  decodeUser,
} from "./protocol";
import { getSetting, setSetting } from "../db";
import {
  clearEmployees,
  deleteEmployee,
  getEmployeeByPin,
  listEmployees,
  upsertEmployeeByPin,
} from "../services/employees";
import {
  attendanceCount,
  clearAttendance,
  listAttendance,
} from "../services/attendance";
import { logActivity } from "../services/activity-log";

export type SessionState = {
  sessionId: number;
  replyId: number;
  authenticated: boolean;
  disabled: boolean;
};

export function newSession(): SessionState {
  return {
    sessionId: Math.floor(Math.random() * 0xffff) || 1,
    replyId: 0,
    authenticated: false,
    disabled: false,
  };
}

export function handlePacket(state: SessionState, raw: Buffer): Buffer[] {
  const pkt = parsePacket(raw);
  if (!pkt) return [];

  state.replyId = (pkt.replyId + 1) & 0xffff;
  const replies: Buffer[] = [];

  const ack = (cmd: number = CMD.ACK_OK, payload: Buffer = Buffer.alloc(0)) =>
    makePacket(cmd, state.sessionId, state.replyId, payload);

  switch (pkt.command) {
    case CMD.CONNECT: {
      const password = getSetting("pull_password", "");
      if (password) {
        const given = pkt.payload.toString("utf8").replace(/\0/g, "");
        if (given && given !== password) {
          logActivity("pull", "Connect rejected (bad password)");
          replies.push(ack(CMD.ACK_UNAUTH));
          break;
        }
      }
      state.authenticated = true;
      logActivity("pull", "Client connected (TCP 4370)");
      replies.push(ack(CMD.ACK_OK));
      break;
    }
    case CMD.EXIT:
      logActivity("pull", "Client disconnected");
      state.authenticated = false;
      replies.push(ack());
      break;
    case CMD.DISABLEDEVICE:
      state.disabled = true;
      replies.push(ack());
      break;
    case CMD.ENABLEDEVICE:
      state.disabled = false;
      replies.push(ack());
      break;
    case CMD.GET_TIME:
      replies.push(ack(CMD.ACK_OK, encodeDeviceTime(new Date())));
      break;
    case CMD.SET_TIME: {
      if (pkt.payload.length >= 4) {
        const sec = pkt.payload.readUInt32LE(0);
        logActivity("pull", `Set time to ${fromZkTime(sec)}`);
      }
      replies.push(ack());
      break;
    }
    case CMD.OPTIONS_RRQ:
    case 11: {
      const sn = getSetting("device_sn", "ZKMOCK001");
      const name = getSetting("device_name", "ZKTeco Mock Device");
      const fw = getSetting("firmware", "Ver 6.60 Mock");
      const info = `~SerialNumber=${sn},~DeviceName=${name},FirmVer=${fw},UserCount=${listEmployees().length},TransactionCount=${attendanceCount()}`;
      replies.push(ack(CMD.ACK_OK, Buffer.from(info, "utf8")));
      break;
    }
    case CMD.OPTIONS_WRQ: {
      const text = pkt.payload.toString("utf8");
      for (const part of text.split(",")) {
        const eq = part.indexOf("=");
        if (eq === -1) continue;
        const k = part.slice(0, eq).replace(/^~/, "").trim();
        const v = part.slice(eq + 1).trim();
        if (k === "SerialNumber" || k === "device_sn") setSetting("device_sn", v);
        if (k === "DeviceName") setSetting("device_name", v);
      }
      replies.push(ack());
      break;
    }
    case CMD.USERTEMP_RRQ:
    case 9: {
      const users = listEmployees();
      const chunks: Buffer[] = [];
      for (const u of users) {
        chunks.push(
          encodeUser({
            pin: u.pin,
            privilege: u.privilege,
            password: u.password,
            name: u.name,
            card: u.card,
            group_id: u.group_id,
            tz: u.tz,
          })
        );
      }
      const data = Buffer.concat(chunks);
      if (data.length > 0) {
        const sizeBuf = Buffer.alloc(4);
        sizeBuf.writeUInt32LE(data.length, 0);
        replies.push(
          makePacket(CMD.PREPARE_DATA, state.sessionId, state.replyId, sizeBuf)
        );
        replies.push(makePacket(CMD.DATA, state.sessionId, state.replyId, data));
      }
      replies.push(ack());
      logActivity("pull", `Sent ${users.length} users`);
      break;
    }
    case CMD.USER_WRQ:
    case 8: {
      const user = decodeUser(pkt.payload);
      if (user) {
        upsertEmployeeByPin({
          pin: user.pin,
          name: user.name,
          password: user.password,
          card: user.card,
          privilege: user.privilege,
          group_id: user.group_id,
        });
        logActivity("pull", `Upsert user ${user.pin}`);
      }
      replies.push(ack());
      break;
    }
    case CMD.DELETE_USER: {
      const uid = pkt.payload.length >= 2 ? pkt.payload.readUInt16LE(0) : 0;
      const pin =
        pkt.payload.length > 2
          ? pkt.payload.toString("utf8", 2).replace(/\0/g, "") || String(uid)
          : String(uid);
      const emp = getEmployeeByPin(pin) || getEmployeeByPin(String(uid));
      if (emp) deleteEmployee(emp.id);
      logActivity("pull", `Delete user ${pin}`);
      replies.push(ack());
      break;
    }
    case CMD.CLEAR_DATA: {
      const n = clearEmployees();
      logActivity("pull", `Cleared users (${n})`);
      replies.push(ack());
      break;
    }
    case CMD.ATTLOG_RRQ:
    case 13: {
      const { items } = listAttendance({ limit: 10000 });
      const chunks = items.map((a) =>
        encodeAttendance({
          pin: a.pin,
          punched_at: a.punched_at,
          status: a.status,
          verify_mode: a.verify_mode,
        })
      );
      const data = Buffer.concat(chunks);
      if (data.length > 0) {
        const sizeBuf = Buffer.alloc(4);
        sizeBuf.writeUInt32LE(data.length, 0);
        replies.push(
          makePacket(CMD.PREPARE_DATA, state.sessionId, state.replyId, sizeBuf)
        );
        const CHUNK = 1024;
        for (let i = 0; i < data.length; i += CHUNK) {
          replies.push(
            makePacket(
              CMD.DATA,
              state.sessionId,
              state.replyId,
              data.subarray(i, i + CHUNK)
            )
          );
        }
      }
      replies.push(ack());
      logActivity("pull", `Sent ${items.length} attendance records`);
      break;
    }
    case CMD.CLEAR_ATTLOG: {
      const n = clearAttendance();
      logActivity("pull", `Cleared attendance (${n})`);
      replies.push(ack());
      break;
    }
    case CMD.CLEAR_ADMIN:
      replies.push(ack());
      break;
    default:
      logActivity("pull", `Unhandled cmd ${pkt.command}`);
      replies.push(ack(CMD.ACK_OK));
      break;
  }

  return replies;
}
