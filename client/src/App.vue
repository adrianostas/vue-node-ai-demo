<script setup lang="ts">
import { ref } from "vue";
import { streamAnalyze } from "./sse";

// The shape we expect back (mirrors the server's jobInsightSchema).
interface JobInsight {
  title: string;
  seniority: "entryLevel" | "midLevel" | "senior";
  skills: string[];
  isRemote: boolean;
  summary: string;
}

const inputText = ref("");
const isLoading = ref(false);
const status = ref("");
const error = ref("");
const result = ref<JobInsight | null>(null);

const analyze = async () => {
  // guard: empty input, or already running (no double-submit)
  if (!inputText.value || isLoading.value) return;

  // reset state for a fresh run
  error.value = "";
  result.value = null;
  status.value = "";
  isLoading.value = true; // <-- this was missing: actually flip loading ON

  try {
    await streamAnalyze(inputText.value, {
      onStatus: (message) => { status.value = message; },
      onResult: (insight) => { result.value = insight as JobInsight; },
      onError: (message) => { error.value = message; },
    });
  } catch (e) {
    console.error("Unexpected error:", e);
    error.value = "Unexpected error";
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <main style="max-width: 640px; margin: 2rem auto; font-family: system-ui; line-height: 1.5;">
    <h1>Job Insight Extractor</h1>
    <p>Paste a job description; Claude returns structured, validated data over SSE.</p>

    <textarea
      v-model="inputText"
      rows="10"
      placeholder="Paste a job description here…"
      style="width: 100%; box-sizing: border-box;"
    ></textarea>

    <button @click="analyze" :disabled="isLoading" style="margin-top: 0.5rem;">
      {{ isLoading ? "Analyzing…" : "Analyze" }}
    </button>

    <p v-if="status" style="color: #555;">{{ status }}</p>
    <p v-if="error" style="color: crimson;">⚠ {{ error }}</p>

    <section
      v-if="result"
      style="margin-top: 1.5rem; padding: 1rem; border: 1px solid #ddd; border-radius: 8px;"
    >
      <h2 style="margin-top: 0;">{{ result.title }}</h2>
      <p><strong>Seniority:</strong> {{ result.seniority }}</p>
      <p><strong>Remote:</strong> {{ result.isRemote ? "Yes" : "No" }}</p>
      <p><strong>Summary:</strong> {{ result.summary }}</p>
      <p style="margin-bottom: 0.25rem;"><strong>Skills:</strong></p>
      <ul style="margin-top: 0;">
        <li v-for="skill in result.skills" :key="skill">{{ skill }}</li>
      </ul>
    </section>
  </main>
</template>
