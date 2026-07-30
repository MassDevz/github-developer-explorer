/**
 * Local Embedding Service using HuggingFace Transformers.js
 * Runs all-MiniLM-L6-v2 locally — no API key needed.
 */

let pipeline = null;
let extractor = null;

/**
 * Initialize the embedding pipeline. Call once at server start.
 */
export async function initEmbeddings() {
  if (extractor) return;

  // Dynamic import for ESM compatibility
  const { pipeline: createPipeline } = await import("@huggingface/transformers");
  pipeline = createPipeline;
  extractor = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
}

/**
 * Generate embedding for a single text.
 * Returns a Float32Array of 384 dimensions.
 */
export async function embedText(text) {
  if (!extractor) {
    throw new Error("Embedding model not initialized. Call initEmbeddings() first.");
  }

  // Truncate very long texts  (model max is ~256 tokens ≈ ~1200 chars)
  const truncated = text.slice(0, 1500);

  const output = await extractor(truncated, {
    pooling: "mean",
    normalize: true,
  });

  return Array.from(output.data);
}

/**
 * Generate embeddings for multiple texts in batch.
 * Returns an array of embedding arrays.
 */
export async function embedBatch(texts) {
  const results = [];

  for (const text of texts) {
    const embedding = await embedText(text);
    results.push(embedding);
  }

  return results;
}
