import { readerFromMemory } from "@/http/request";
import type { BodyReader, HTTPRes } from "@/http/types";
import fs from "node:fs/promises";
import path from "node:path";

const STATIC_ROOT = path.resolve(process.cwd(), "public");

function resp404() {
  return {
    code: 404,
    headers: [Buffer.from("Server: barehttp")],
    body: readerFromMemory(Buffer.from("File not found\n")),
  }
}

function readerFromStaticFile(fp: fs.FileHandle, size: number): BodyReader { 
  let got = 0;
  const buf = Buffer.alloc(65536);
  return {
    length: size,
    read: async (): Promise<Buffer> => {
      const r = await fp.read({ buffer: buf });
      got += r.bytesRead;

      if (got > size || (got < size && r.bytesRead === 0)) { 
        throw new Error("file size changed, abandoning read");
      }

      return r.buffer.subarray(0, r.bytesRead);
    },
    close: async () => await fp.close(),
  }
}

export async function serveStaticFile(pathStr: string): Promise<HTTPRes> {
  let fp: null | fs.FileHandle = null;

  try {
    const realRoot = await fs.realpath(STATIC_ROOT);
    const filePath = await fs.realpath(
      path.resolve(realRoot, pathStr)
    );

    const relativePath = path.relative(realRoot, filePath);

    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      return resp404();
    }

    fp = await fs.open(filePath, "r");
    const stat = await fp.stat();

    if (!stat.isFile()) { 
      return resp404();
    }

    const size = stat.size;

    const reader: BodyReader = readerFromStaticFile(fp, size);

    fp = null;
    return {
      code: 200,
      headers: [Buffer.from("Server: barehttp")],
      body: reader,
    }
  } catch (exc) {
    console.info("error serving file", exc);
    return resp404();
  } finally {
    await fp?.close();
  }
}