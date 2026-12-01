import { describe, expect, it } from "vitest";
import { cutMessage, fieldGet, parseHTTPReq } from "@/http/parser";
import { HTTPError } from "@/http/http-error";
import type { DynBuf } from "@/buffer/dynamic-buffer";

describe("HTTP parser", () => {
  it("parses a valid HTTP request", () => {
    const req = parseHTTPReq(
      Buffer.from("GET /hello HTTP/1.1\r\nHost: localhost\r\n\r\n"),
    );

    expect(req).toMatchObject({
      method: "GET",
      uri: "/hello",
      version: "HTTP/1.1",
    });
    expect(req.headers).toHaveLength(1);
  });

  it("rejects a malformed request line", () => {
    expect(() =>
      parseHTTPReq(Buffer.from("GET /hello\r\nHost: localhost\r\n\r\n")),
    ).toThrow(HTTPError);
  });

  it("extracts one message and leaves the next request buffered", () => {
    const first = Buffer.from("GET /one HTTP/1.1\r\nHost: local\r\n\r\n");
    const second = Buffer.from("GET /two HTTP/1.1\r\nHost: local\r\n\r\n");
    const data = Buffer.concat([first, second]);
    const buf: DynBuf = { data, start: 0, length: data.length };

    const req = cutMessage(buf);

    expect(req?.uri).toBe("/one");
    expect(
      buf.data.subarray(buf.start, buf.start + buf.length).toString(),
    ).toBe(second.toString());
  });

  it("looks up header names without case sensitivity", () => {
    const value = fieldGet(
      [Buffer.from("Content-Length: 12")],
      "content-length",
    );

    expect(value?.toString()).toBe("12");
  });
});
