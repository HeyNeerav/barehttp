import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import { serveStaticFile } from "@/handlers/static";

const publicDir = path.resolve(process.cwd(), "public");
const fixturePath = path.join(publicDir, "vitest-fixture.txt");

async function readBody(body: {
  read: () => Promise<Buffer>;
}): Promise<Buffer> {
  const chunks: Buffer[] = [];
  while (true) {
    const chunk = await body.read();
    if (chunk.length === 0) break;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

beforeAll(async () => {
  await fs.mkdir(publicDir, { recursive: true });
  await fs.writeFile(fixturePath, "BareHTTP static file test");
});

afterAll(async () => {
  await fs.rm(fixturePath, { force: true });
});

describe("static file handler", () => {
  it("serves an existing file", async () => {
    const response = await serveStaticFile("vitest-fixture.txt");

    expect(response.code).toBe(200);
    expect((await readBody(response.body)).toString()).toBe(
      "BareHTTP static file test",
    );
    await response.body.close?.();
  });

  it("returns 404 for a missing file", async () => {
    const response = await serveStaticFile("does-not-exist.txt");

    expect(response.code).toBe(404);
    expect((await readBody(response.body)).toString()).toContain(
      "File not found",
    );
  });

  it("rejects a path that resolves outside the public directory", async () => {
    const response = await serveStaticFile("../package.json");

    expect(response.code).toBe(404);
  });
});
