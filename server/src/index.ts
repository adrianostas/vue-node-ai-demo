import express from "express";
import cors from "cors";
import { analyzeRequestSchema } from "./schema.ts";
import { analyzeJobDescription } from "./llm.ts";

const app = express();
app.use(cors()); // allow the Vue dev server (different port) to call us
app.use(express.json({ limit: "1mb" }));

const PORT = Number(process.env.PORT) || 3001;

/**
 * POST /api/analyze   body: { text: string }
 *
 * This is a Server-Sent Events (SSE) endpoint. Instead of one JSON reply, we
 * hold the connection OPEN and push a series of named events as work happens:
 *   status  -> human-readable progress
 *   result  -> the validated JobInsight
 *   error   -> a clean failure message (fail-loud)
 *
 * SSE wire format is just text: each message is `event: <name>\n` followed by
 * `data: <payload>\n\n` (the blank line terminates the message). This is the
 * "long-lived connection" model — the opposite of a serverless handler that
 * returns once and dies.
 */
app.post("/api/analyze", async (req, res) => {
  // 1) Validate the REQUEST first — bad input never reaches Claude (fail-loud).
  const parsed = analyzeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
    return;
  }

  // 2) Switch this response into SSE mode.
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Small helper to format one SSE message.
  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    send("status", "Analyzing job description with Claude…");
    const insight = await analyzeJobDescription(parsed.data.text);
    send("result", insight);
    send("status", "Done.");
  } catch (err) {
    // Any failure from the LLM/validation layer surfaces as a loud SSE error.
    const message = err instanceof Error ? err.message : "Unknown error";
    send("error", message);
  } finally {
    res.end(); // close the stream
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
