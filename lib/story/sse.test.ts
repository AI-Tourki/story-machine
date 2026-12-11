import { test } from "node:test";
import assert from "node:assert/strict";
import { sseToText } from "./sse.ts";

async function run(chunks: string[]): Promise<string> {
  const source = new ReadableStream<string>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
  return new Response(source.pipeThrough(sseToText()).pipeThrough(new TextEncoderStream())).text();
}

const delta = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;

test("should join content deltas and ignore comments and [DONE]", async () => {
  const out = await run([": OPENROUTER PROCESSING\n\n", delta("Once "), delta("upon"), "data: [DONE]\n\n"]);
  assert.equal(out, "Once upon");
});

test("should rebuild a line that arrives split across chunks", async () => {
  const line = delta("حكاية");
  const middle = Math.floor(line.length / 2);
  assert.equal(await run([line.slice(0, middle), line.slice(middle)]), "حكاية");
});

test("should fail the stream when the reply is cut off by max_tokens", async () => {
  const cutOff = `data: ${JSON.stringify({ choices: [{ delta: { content: "" }, finish_reason: "length" }] })}\n\n`;
  await assert.rejects(run([delta("Once upon a"), cutOff]), /cut off/);
});

test("should fail the stream when OpenRouter sends an error chunk", async () => {
  const error = `data: ${JSON.stringify({ error: { message: "Provider disconnected" }, choices: [] })}\n\n`;
  await assert.rejects(run([delta("Once"), error]), /Provider disconnected/);
});
