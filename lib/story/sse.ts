// OpenRouter streams Server-Sent Events: "data: {json}" lines, ": comment" keep-alives and "data: [DONE]".
// This keeps only the story text. Network chunks can split a line in half, so a partial line waits in `buffer`.
export function sseToText(): TransformStream<string, string> {
  let buffer = "";
  return new TransformStream({
    transform(chunk, controller) {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const text = textFromLine(line);
        if (text) controller.enqueue(text);
      }
    },
    flush(controller) {
      const text = textFromLine(buffer);
      if (text) controller.enqueue(text);
    },
  });
}

type StreamChunk = {
  error?: { message?: string };
  choices?: { delta?: { content?: string | null } }[];
};

function textFromLine(rawLine: string): string {
  const line = rawLine.trim();
  if (!line.startsWith("data:")) return "";
  const data = line.slice("data:".length).trim();
  if (data === "[DONE]") return "";

  const chunk = JSON.parse(data) as StreamChunk;
  // The provider can fail after the 200 status was sent; this error ends the stream for the reader too.
  if (chunk.error) throw new Error(`OpenRouter stream error: ${chunk.error.message ?? "unknown"}`);
  return chunk.choices?.[0]?.delta?.content ?? "";
}
