import { HTTPError } from "./http-error";
import { cutMessage } from "./parser";
import { writeHTTPResp } from "./response";
import type { BodyReader, HTTPReq, HTTPRes } from "./types";
import { readerFromMemory, readerFromReq } from "./request";

import { handleReq } from "@/handlers";
import type { TCPConn } from "@/tcp/types";
import { createBufferedWriter, soRead } from "@/tcp/connection";
import { bufPush, type DynBuf } from "@/buffer/dynamic-buffer";

export async function serveClient(conn: TCPConn): Promise<void> {
  const { socket } = conn;
  const buf: DynBuf = {
    data: Buffer.alloc(0),
    length: 0,
    start: 0,
  };

  const writer = createBufferedWriter(conn);

  while (true) {
    const msg: null | HTTPReq = cutMessage(buf);

    if (!msg) {
      const data = await soRead(conn);
      bufPush(buf, data);

      if (data.length === 0) {
        console.log("end connection", socket.remoteAddress, socket.remotePort);
        if (buf.length === 0) {
          return;
        }
        throw new HTTPError(400, "Unexpected EOF");
      }
      continue;
    }

    const reqBody: BodyReader = readerFromReq(conn, buf, msg);
    const res: HTTPRes = await handleReq(msg, reqBody);
    try {
      await writeHTTPResp(writer, res);
    } finally {
      await res.body.close?.();
    }

    if (msg.version === "HTTP/1.0") {
      return;
    }

    while ((await reqBody.read()).length > 0) {}
  }
}

export async function newConn(conn: TCPConn): Promise<void> {
  const { socket } = conn;
  console.log("new connection", socket.remoteAddress, socket.remotePort);

  try {
    await serveClient(conn);
  } catch (exc) {
    console.error("Error serving client:", exc);

    if (exc instanceof HTTPError) {
      const resp: HTTPRes = {
        code: exc.code,
        headers: [],
        body: readerFromMemory(Buffer.from(exc.message + "\n")),
      };

      try {
        const writer = createBufferedWriter(conn);
        await writeHTTPResp(writer, resp);
      } catch (exc) {}
    }
  } finally {
    socket.destroy();
  }
}
