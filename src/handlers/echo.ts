import { readerFromMemory } from "@/http/request";
import type { BodyReader, HTTPRes } from "@/http/types";

export async function handleEcho(body: BodyReader): Promise<HTTPRes> {
  const chunks: Buffer[] = [];

  while (true) {
    const data = await body.read();

    if (data.length === 0) {
      break;
    }

    chunks.push(data);
  }

  return {
    code: 200,
    headers: [Buffer.from("Server: barehttp")],
    body: readerFromMemory(Buffer.concat(chunks)),
  };
}
