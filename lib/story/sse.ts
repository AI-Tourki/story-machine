// OpenRouter streams Server-Sent Events: "data: {json}" lines, ": comment" keep-alives and "data: [DONE]".
// This keeps only the story text. Network chunks can split a line in half, so a partial line waits in `buffer`.
export function sseToText(): TransformStream<string, string> {
  let buffer = "";

  function emit(line: string, controller: TransformStreamDefaultController<string>) {
    try {
      const text = textFromLine(line);
      if (text) controller.enqueue(text);
    } catch (error) {
      // The browser only sees the stream stop, so this log is the one place the reason shows up.
      console.error(error);
      throw error;
    }
  }

  return new TransformStream({
    transform(chunk, controller) {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) emit(line, controller);
    },
    flush(controller) {
      emit(buffer, controller);
    },
  });
}

type StreamChunk = {
  error?: { message?: string };
  choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[];
};

function textFromLine(rawLine: string): string {
  const line = rawLine.trim();
  if (!line.startsWith("data:")) return "";
  const data = line.slice("data:".length).trim();
  if (data === "[DONE]") return "";

  const chunk = JSON.parse(data) as StreamChunk;
  // The provider can fail after the 200 status was sent; this error ends the stream for the reader too.
  if (chunk.error) throw new Error(`OpenRouter stream error: ${chunk.error.message ?? "unknown"}`);
  const choice = chunk.choices?.[0];
  // "length" means max_tokens ran out mid-scene: the choices never arrived, so treat it as a failure.
  if (choice?.finish_reason === "length") throw new Error("OpenRouter reply was cut off by max_tokens");
  return choice?.delta?.content ?? "";
}
