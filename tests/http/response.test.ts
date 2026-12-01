import { describe, expect, it } from "vitest";
import { encodeHTTPResp } from "@/http/response";
import { readerFromMemory } from "@/http/request";
import type { HTTPRes } from "@/http/types";

describe("HTTP response encoding", () => {
  it("encodes the status line, headers, and header terminator", () => {
    const resp: HTTPRes = {
      code: 200,
      headers: [Buffer.from("Server: barehttp")],
      body: readerFromMemory(Buffer.from("ok")),
    };
    const output = Buffer.alloc(256);
    const written = encodeHTTPResp(resp, output);

    expect(output.subarray(0, written).toString()).toBe(
      "HTTP/1.1 200 OK\r\nServer: barehttp\r\n\r\n",
    );
  });

  it("encodes a not-found status", () => {
    const resp: HTTPRes = {
      code: 404,
      headers: [],
      body: readerFromMemory(Buffer.alloc(0)),
    };
    const output = Buffer.alloc(128);
    const written = encodeHTTPResp(resp, output);

    expect(output.subarray(0, written).toString()).toBe(
      "HTTP/1.1 404 Not Found\r\n\r\n",
    );
  });
});
