import { handlePacket, newSession } from "./handlers";
import { logActivity } from "../services/activity-log";

type SockData = {
  session: ReturnType<typeof newSession>;
  buffer: Buffer;
};

export function startPullServer(port: number) {
  const server = Bun.listen<SockData>({
    hostname: "0.0.0.0",
    port,
    socket: {
      data(socket, data) {
        socket.data.buffer = Buffer.concat([
          socket.data.buffer,
          Buffer.from(data),
        ]);

        while (socket.data.buffer.length >= 10) {
          if (socket.data.buffer.readUInt16LE(0) !== 0x5050) {
            let found = -1;
            for (let i = 1; i < socket.data.buffer.length - 1; i++) {
              if (socket.data.buffer.readUInt16LE(i) === 0x5050) {
                found = i;
                break;
              }
            }
            if (found === -1) {
              socket.data.buffer = Buffer.alloc(0);
              break;
            }
            socket.data.buffer = socket.data.buffer.subarray(found);
            continue;
          }

          let end = socket.data.buffer.length;
          for (let i = 2; i < socket.data.buffer.length - 1; i++) {
            if (socket.data.buffer.readUInt16LE(i) === 0x5050) {
              end = i;
              break;
            }
          }

          const packet = socket.data.buffer.subarray(0, end);
          socket.data.buffer = socket.data.buffer.subarray(end);
          try {
            const replies = handlePacket(socket.data.session, packet);
            for (const r of replies) {
              socket.write(r);
            }
          } catch (e) {
            logActivity("pull", `Handler error: ${(e as Error).message}`);
          }
        }
      },
      open(socket) {
        socket.data = {
          session: newSession(),
          buffer: Buffer.alloc(0),
        };
        logActivity("pull", `TCP connection from ${socket.remoteAddress}`);
      },
      close() {
        logActivity("pull", "TCP connection closed");
      },
      error(_socket, error) {
        logActivity("pull", `TCP error: ${error.message}`);
      },
    },
  });

  console.log(`📡 Pull SDK (virtual device) listening on TCP ${port}`);
  return server;
}
