/**
 * In-memory Vector Store with disk caching.
 * Stores embeddings namespaced per repo with cosine similarity search.
 */

import { readFile, writeFile, mkdir, unlink } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, "..", "cache");

// In-memory store: Map<repoKey, { chunks: [], embeddings: [] }>
const store = new Map();

function repoKey(owner, repo) {
  return `${owner}/${repo}`;
}

function cachePath(owner, repo) {
  return path.join(CACHE_DIR, `${owner}_${repo}.json`);
}

/**
 * Check if a repo is already indexed.
 */
export function isIndexed(owner, repo) {
  return store.has(repoKey(owner, repo));
}

/**
 * Store chunks and their embeddings for a repo.
 */
export async function storeVectors(owner, repo, chunks, embeddings) {
  const key = repoKey(owner, repo);

  store.set(key, {
    chunks,
    embeddings,
    indexedAt: Date.now(),
  });

  // Persist to disk
  try {
    if (!existsSync(CACHE_DIR)) {
      await mkdir(CACHE_DIR, { recursive: true });
    }
    await writeFile(
      cachePath(owner, repo),
      JSON.stringify({ chunks, embeddings, indexedAt: Date.now() }),
      "utf-8"
    );
  } catch (err) {
    console.warn("Failed to cache vectors to disk:", err.message);
  }
}

/**
 * Try to load cached vectors from disk.
 */
export async function loadFromCache(owner, repo) {
  if (store.has(repoKey(owner, repo))) return true;

  try {
    const fp = cachePath(owner, repo);
    if (!existsSync(fp)) return false;

    const raw = await readFile(fp, "utf-8");
    const data = JSON.parse(raw);

    store.set(repoKey(owner, repo), {
      chunks: data.chunks,
      embeddings: data.embeddings,
      indexedAt: data.indexedAt,
    });

    return true;
  } catch {
    return false;
  }
}

/**
 * Cosine similarity between two vectors.
 */
function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

/**
 * Search for the top-N most similar chunks to a query embedding.
 */
export function search(owner, repo, queryEmbedding, topN = 8) {
  const key = repoKey(owner, repo);
  const data = store.get(key);

  if (!data) {
    throw new Error(`Repo ${key} is not indexed.`);
  }

  const scored = data.embeddings.map((emb, i) => ({
    score: cosineSimilarity(queryEmbedding, emb),
    chunk: data.chunks[i],
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topN);
}


/**
 * Delete a repo's index (for re-indexing).
 */
export async function deleteIndex(owner, repo) {
  store.delete(repoKey(owner, repo));
  
  const fp = cachePath(owner, repo);
  if (existsSync(fp)) {
    try {
      await unlink(fp);
    } catch (err) {
      console.warn("Failed to delete cache file:", err.message);
    }
  }
}

/**
 * Get index stats for a repo.
 */
export function getIndexStats(owner, repo) {
  const key = repoKey(owner, repo);
  const data = store.get(key);
  if (!data) return null;

  return {
    totalChunks: data.chunks.length,
    indexedAt: data.indexedAt,
    files: [...new Set(data.chunks.map((c) => c.filePath))].length,
  };
}
