import { handleEcho } from "./echo";
import { handleSheep } from "./sheep";

import { readerFromMemory } from "@/http/request";
import type { BodyReader, HTTPReq, HTTPRes } from "@/http/types";
import { serveStaticFile } from "./static";

export async function handleReq(
  req: HTTPReq,
  body: BodyReader,
): Promise<HTTPRes> {
  const uri = req.uri.toString();

  if (uri.startsWith("/files/")) {
    return serveStaticFile(uri.substring("/files/".length));
  }

  switch (uri) {
    case "/echo":
      return handleEcho(body);

    case "/sheep":
      return handleSheep();

    default:
      return {
        code: 200,
        headers: [Buffer.from("Server: barehttp")],
        body: readerFromMemory(Buffer.from("hello world\n")),
      };
  }
}
