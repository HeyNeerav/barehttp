import { describe, expect, it } from "vitest";
import { readerFromMemory } from "@/http/request";

describe("BodyReader", () => {
  it("returns in-memory data once and then signals EOF", async () => {
    const reader = readerFromMemory(Buffer.from("hello"));

    expect((await reader.read()).toString()).toBe("hello");
    expect((await reader.read()).length).toBe(0);
  });
});
