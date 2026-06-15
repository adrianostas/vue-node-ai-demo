import Anthropic from "@anthropic-ai/sdk";
import { type JobInsight, jobInsightSchema } from "./schema.ts";

/**
 * Calls Claude to turn a free-text job description into a validated JobInsight.
 *
 * MOCK mode (MOCK=1) skips the real API call and returns canned output — but
 * it still flows through the SAME validation below, so it's a real smoke test
 * of the parse/validate path, not a silent fake. (Explicit opt-in flag, so it
 * never masquerades as a real result — in line with the "fail-loud" value.)
 */

const MOCK = process.env.MOCK === "1";

// Fail loud at startup if the key is missing — unless we're in MOCK mode.
const apiKey = process.env.ANTHROPIC_API_KEY;
if (!MOCK && !apiKey) {
  throw new Error(
    "ANTHROPIC_API_KEY is not set. Copy server/.env.example to .env and add your key (or run with MOCK=1).",
  );
}

const client = MOCK ? null : new Anthropic({ apiKey });

export async function analyzeJobDescription(text: string): Promise<JobInsight> {
  let raw: string;

  if (MOCK) {
    // Canned model output — pretend Claude returned this JSON string.
    raw = JSON.stringify({
      title: "Full-Stack Engineer (Vue 3 / Node / AI-native)",
      seniority: "midLevel",
      skills: ["Vue 3", "TypeScript", "Node.js (ESM)", "LLM integration", "Zod", "SSE", "Vitest"],
      isRemote: true,
      summary: "Mock result — part-time full-stack role building an AI-native delivery platform.",
    });
  } else {
    const message = await client!.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 1024,
      // We instruct the model to return ONLY JSON matching our schema's shape.
      system:
        "You extract structured data from job descriptions. " +
        "Respond with ONLY a raw JSON object, no markdown, no prose. " +
        'Shape: { "title": string, "seniority": "entryLevel"|"midLevel"|"senior", ' +
        '"skills": string[], "isRemote": boolean, "summary": string }',
      messages: [{ role: "user", content: text }],
    });
    raw = message.content.find((b) => b.type === "text")?.text ?? "";
  }

  try {
    // Both a malformed-JSON response and a wrong-shape response fail the same
    // way — loudly and logged.
    const parsed = JSON.parse(raw);
    return jobInsightSchema.parse(parsed);
  } catch (e) {
    console.error("Failed to parse Claude output. Raw response was:\n", raw, "\nError:", e);
    throw new Error("Claude returned data that did not match the expected shape.");
  }
}
