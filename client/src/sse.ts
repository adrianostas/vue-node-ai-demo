/**
 * Reads our server's SSE stream.
 *
 * Why not the browser's built-in `EventSource`? Because EventSource can only
 * make GET requests and can't send a JSON body — and we need to POST the job
 * description text. So we POST with fetch() and parse the SSE stream ourselves
 * from the response body. Same wire format the server writes:
 *
 *     event: <name>\n
 *     data: <json>\n
 *     \n                <- blank line ends one message
 */

export interface SseHandlers {
  onStatus?: (message: string) => void;
  onResult?: (insight: unknown) => void;
  onError?: (message: string) => void;
}

export async function streamAnalyze(text: string, handlers: SseHandlers): Promise<void> {
  const res = await fetch("http://localhost:3001/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!res.ok || !res.body) {
    handlers.onError?.(`Request failed (${res.status})`);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  // Read chunks as they arrive. A chunk may contain part of a message, one
  // message, or several — so we buffer and split on the blank-line separator.
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const messages = buffer.split("\n\n");
    buffer = messages.pop() ?? ""; // keep any trailing partial message

    for (const message of messages) {
      let event = "message";
      let data = "";
      for (const line of message.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      if (!data) continue;
      const payload = JSON.parse(data);

      if (event === "status") handlers.onStatus?.(payload);
      else if (event === "result") handlers.onResult?.(payload);
      else if (event === "error") handlers.onError?.(payload);
    }
  }
}
