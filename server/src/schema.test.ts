import { describe, it, expect } from "vitest";
import { jobInsightSchema } from "./schema.ts";

/**
 * Tests for the data contract. The point isn't to test that "valid data is
 * valid" — it's to PROVE the schema REJECTS bad data, because that rejection
 * is what makes the fail-loud behavior real.
 *
 * Vitest basics you'll use:
 *   expect(x).toBe(true)            expect(fn).toThrow()
 *   schema.safeParse(data) -> { success: true, data } | { success: false, error }
 *   schema.parse(data)     -> returns data OR throws
 */

const validInsight = {
  title: "Full-Stack Engineer",
  seniority: "senior",
  skills: ["Vue", "Node", "TypeScript"],
  isRemote: true,
  summary: "Build features end to end on a Vue 3 / Node stack.",
};

describe("jobInsightSchema", () => {
  // Example test (done for you) — the happy path:
  it("accepts a well-formed insight", () => {
    const result = jobInsightSchema.safeParse(validInsight);
    expect(result.success).toBe(true);
  });

  // ──────────────────────────────────────────────────────────────────────────
  // TODO (your part): add tests that prove the schema REJECTS bad data.
  // Pick at least two of these (or your own). Use `validInsight` as a base and
  // override one field to make it invalid, e.g.:
  //   { ...validInsight, seniority: "wizard" }   // not in the enum
  //   { ...validInsight, title: "" }             // fails .min(1)
  //   { ...validInsight, isRemote: "yes" }       // wrong type (string, not bool)
  //   { ...validInsight, skills: "Vue" }         // wrong type (string, not array)
  //
  // Assert that .safeParse(...).success is false for each.
  // ──────────────────────────────────────────────────────────────────────────
});
