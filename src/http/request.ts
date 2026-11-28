import { HTTPError } from "./http-error";
import { fieldGet, parseDec } from "./parser";
import type { BodyReader, BufferGenerator, HTTPReq, HTTPRes } from "./types";

import { soRead } from "@/tcp/connection";
import type { TCPConn } from "@/tcp/types";
import { bufPop, bufPush, type DynBuf } from "@/buffer/dynamic-buffer";

const CRLF = Buffer.from("\r\n");

export function readerFromConnLength(
  conn: TCPConn,
  buf: DynBuf,
  remain: number,
): BodyReader {
  return {
    length: remain,
    read: async (): Promise<Buffer> => {
      if (remain === 0) {
        return Buffer.from("");
      }
      if (buf.length === 0) {
        const data = await soRead(conn);
        bufPush(buf, data);
        if (data.length === 0) {
          throw new Error("unexpected EOF");
        }
      }

      const consume = Math.min(buf.length, remain);
      remain -= consume;
      const data = Buffer.from(
        buf.data.subarray(buf.start, buf.start + consume),
      );
      bufPop(buf, consume);
      return data;
    },
  };
}

export async function bufExpectMore(conn: TCPConn, buf: DynBuf, msg: string) {
  const data = await soRead(conn);
  bufPush(buf, data);
  if (data.length === 0) {
    throw new Error(`unexpected EOF: ${msg}`);
  }
}

async function* readChunks(conn: TCPConn, buf: DynBuf): BufferGenerator {
  for (let last = false; !last; ) {
    const idx = buf.data
      .subarray(buf.start, buf.start + buf.length)
      .indexOf(CRLF);

    if (idx < 0) {
      await bufExpectMore(conn, buf, "chunk size");
      continue;
    }

    const sizeLine = buf.data.subarray(buf.start, buf.start + idx);
    let remain = parseInt(sizeLine.toString(), 16);

    bufPop(buf, idx + 2);

    last = remain === 0;

    while (remain > 0) {
      if (buf.length === 0) {
        await bufExpectMore(conn, buf, "chunk data");
      }

      const consume = Math.min(remain, buf.length);
      const data = Buffer.from(
        buf.data.subarray(buf.start, buf.start + consume),
      );

      bufPop(buf, consume);
      remain -= consume;
      yield data;
    }

    bufPop(buf, 2);
  }
}

export function readerFromConnEOF(conn: TCPConn, buf: DynBuf): BodyReader {
  return {
    length: -1,
    read: async (): Promise<Buffer> => {
      if (buf.length === 0) {
        const data = await soRead(conn);
        if (data.length === 0) {
          return Buffer.from("");
        }

        bufPush(buf, data);
      }

      const data = Buffer.from(
        buf.data.subarray(buf.start, buf.start + buf.length),
      );
      bufPop(buf, buf.length);
      return data;
    },
  };
}

export function readerFromGenerator(gen: BufferGenerator): BodyReader {
  return {
    length: -1,
    read: async (): Promise<Buffer> => {
      const r = await gen.next();
      if (r.done) {
        return Buffer.from(""); //EOF
      } else {
        console.assert(r.value.length > 0);
        return r.value;
      }
    },
  };
}

export function readerFromReq(conn: TCPConn, buf: DynBuf, req: HTTPReq) {
  let bodyLen = -1;
  const contentLen = fieldGet(req.headers, "Content-Length");
  if (contentLen) {
    bodyLen = parseDec(contentLen.toString("latin1"));
    if (isNaN(bodyLen)) {
      throw new HTTPError(400, "bad Content-Length");
    }
  }

  const bodyAllowed = !(req.method === "GET" || req.method === "HEAD");
  const chunked =
    fieldGet(req.headers, "Transfer-Encoding")?.equals(
      Buffer.from("chunked"),
    ) || false;

  if (!bodyAllowed && (bodyLen > 0 || chunked)) {
    throw new HTTPError(400, "HTTP body not allowed");
  }

  if (!bodyAllowed) {
    bodyLen = 0;
  }

  if (bodyLen >= 0) {
    return readerFromConnLength(conn, buf, bodyLen);
  } else if (chunked) {
    return readerFromGenerator(readChunks(conn, buf));
  } else {
    return readerFromConnEOF(conn, buf);
  }
}

export function readerFromMemory(data: Buffer): BodyReader {
  let done = false;
  return {
    length: data.length,
    read: async (): Promise<Buffer> => {
      if (done) {
        return Buffer.from("");
      } else {
        done = true;
        return data;
      }
    },
  };
}

async function* countSheep(): BufferGenerator {
  for (let i = 0; i < 100; i++) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    yield Buffer.from(`${i}\n`);
  }
}

export async function handleReq(
  req: HTTPReq,
  body: BodyReader,
): Promise<HTTPRes> {
  let resp: BodyReader;
  switch (req.uri) {
    case "/sheep":
      resp = readerFromGenerator(countSheep());
      break;
    case "/echo":
      const chunks: Buffer[] = [];

      while (true) {
        const data = await body.read();
        if (data.length === 0) {
          break;
        }
        chunks.push(data);
      }
      resp = readerFromMemory(Buffer.concat(chunks));
      break;
    default:
      resp = readerFromMemory(Buffer.from("hello world\n"));
  }

  return {
    code: 200,
    headers: [Buffer.from("Server: barehttp")],
    body: resp,
  };
}
