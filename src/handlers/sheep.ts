import { readerFromGenerator } from "@/http/request";
import type { HTTPRes, BufferGenerator } from "@/http/types";

async function* countSheep(): BufferGenerator {
  for (let i = 1; i <= 10; i++) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    yield Buffer.from(`${i}\n`);
  }
}

export async function handleSheep(): Promise<HTTPRes> {
  return {
    code: 200,
    headers: [Buffer.from("Server: barehttp")],
    body: readerFromGenerator(countSheep()),
  };
}
