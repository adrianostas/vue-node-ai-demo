import { z } from "zod";

/**
 * The data CONTRACTS for this app.
 *
 * We validate BOTH sides of the boundary (Adrian's idea):
 *   - analyzeRequestSchema : the user's input text  (reject empty/garbage early)
 *   - jobInsightSchema     : the structured result we force Claude's output into
 *
 * Schema-first: we DEFINE the Zod schema and DERIVE the TS type via z.infer,
 * so the runtime validator and the compile-time type can never drift apart.
 */

// ── Request: what the client sends us ───────────────────────────────────────
export const analyzeRequestSchema = z.object({
  text: z.string().min(1, "text is required").max(20_000),
});
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;

// ── Response: the structured "insight" Claude must return ────────────────────
// (This is your interface + enum, expressed the Zod way.)
export const jobInsightSchema = z.object({
  title: z.string().min(1).describe("The job title, e.g. 'Full-Stack Engineer'"),
  seniority: z
    .enum(["entryLevel", "midLevel", "senior"])
    .describe("Experience level the role targets"),
  skills: z
    .array(z.string().min(1))
    .max(20)
    .describe("Key technical skills/tools the role requires"),
  isRemote: z.boolean().describe("True if the role can be done fully remotely"),
  summary: z.string().min(1).max(400).describe("One- or two-sentence summary"),
});

// The TS type, for free — identical to the interface you hand-wrote, but now
// it's GENERATED from the schema, so it always matches what we validate.
export type JobInsight = z.infer<typeof jobInsightSchema>;
