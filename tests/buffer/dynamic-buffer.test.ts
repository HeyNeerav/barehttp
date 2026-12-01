import { describe, expect, it } from "vitest";
import {
  bufGet,
  bufPop,
  bufPush,
  type DynBuf,
} from "@/buffer/dynamic-buffer";

function createBuffer(capacity = 8): DynBuf {
  return {
    data: Buffer.alloc(capacity),
    start: 0,
    length: 0,
  };
}

describe("DynamicBuffer", () => {
  it("pushes data and returns the buffered bytes", () => {
    const buf = createBuffer();

    bufPush(buf, Buffer.from("hello"));

    expect(bufGet(buf).toString()).toBe("hello");
    expect(buf.length).toBe(5);
  });

  it("pops consumed data", () => {
    const buf = createBuffer();
    bufPush(buf, Buffer.from("hello"));

    bufPop(buf, 2);

    expect(bufGet(buf).toString()).toBe("llo");
    expect(buf.length).toBe(3);
  });

  it("grows when pushed data exceeds capacity", () => {
    const buf = createBuffer(4);
    bufPush(buf, Buffer.from("hello world"));

    expect(bufGet(buf).toString()).toBe("hello world");
    expect(buf.data.length).toBeGreaterThanOrEqual(11);
  });
});
