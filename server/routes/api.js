/**
 * API Routes for repo indexing and chat.
 */

import { Router } from "express";
import { fetchRepoTree, fetchFileContents } from "../services/github.js";
import { chunkFile } from "../services/chunker.js";
import { embedText, embedBatch } from "../services/embeddings.js";
import {
  isIndexed,
  storeVectors,
  loadFromCache,
  search,
  deleteIndex,
  getIndexStats,
} from "../services/vectorStore.js";
import { streamChat } from "../services/llm.js";

const router = Router();

// Track active indexing jobs to avoid duplicate work
const activeJobs = new Set();

/**
 * POST /api/index
 * Index a GitHub repository. Streams SSE progress events.
 */
async function handleIndex(req, res) {
  const { owner, repo } = req.body;

  if (!owner || !repo) {
    return res.status(400).json({ error: "owner and repo are required." });
  }

  const jobKey = `${owner}/${repo}`;

  // Check if already indexed (in memory or on disk)
  if (isIndexed(owner, repo)) {
    const stats = getIndexStats(owner, repo);
    return res.json({ status: "already_indexed", ...stats });
  }

  // Try loading from disk cache
  const loaded = await loadFromCache(owner, repo);
  if (loaded) {
    const stats = getIndexStats(owner, repo);
    return res.json({ status: "already_indexed", ...stats });
  }

  // Check if indexing is already in progress
  if (activeJobs.has(jobKey)) {
    return res.status(409).json({ error: "Indexing already in progress for this repo." });
  }

  // Set up SSE
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  activeJobs.add(jobKey);

  try {
    // Step 1: Fetch file tree
    sendEvent("status", { stage: "tree", message: "Fetching repository file tree..." });

    const { files, totalFiles, truncated, tooLarge } = await fetchRepoTree(owner, repo);

    if (totalFiles === 0) {
      sendEvent("error", { message: "No indexable files found in this repository." });
      res.end();
      return;
    }

    if (tooLarge) {
      sendEvent("warning", {
        message: `Repository has ${totalFiles} files. Indexing first 500 most important files.`,
      });
    }

    sendEvent("status", {
      stage: "fetch",
      message: `Found ${totalFiles} files. Starting content fetch...`,
      totalFiles,
    });

    // Step 2: Fetch contents and chunk
    const allChunks = [];
    const fetchGen = fetchFileContents(owner, repo, files, (fetched, total, currentFile) => {
      sendEvent("progress", {
        stage: "fetch",
        fetched,
        total,
        currentFile,
        message: `Fetching ${fetched}/${total}: ${currentFile}`,
      });
    });

    for await (const { path: filePath, content } of fetchGen) {
      const chunks = chunkFile(filePath, content, jobKey);
      allChunks.push(...chunks);
    }

    if (allChunks.length === 0) {
      sendEvent("error", { message: "No content could be extracted from this repository." });
      res.end();
      return;
    }

    sendEvent("status", {
      stage: "embed",
      message: `Generating embeddings for ${allChunks.length} chunks...`,
      totalChunks: allChunks.length,
    });

    // Step 3: Generate embeddings
    const embeddings = [];
    const EMBED_BATCH_SIZE = 10;

    for (let i = 0; i < allChunks.length; i += EMBED_BATCH_SIZE) {
      const batch = allChunks.slice(i, i + EMBED_BATCH_SIZE);
      const batchTexts = batch.map(
        (c) => `File: ${c.filePath}\n${c.content}`
      );
      const batchEmbeddings = await embedBatch(batchTexts);
      embeddings.push(...batchEmbeddings);

      sendEvent("progress", {
        stage: "embed",
        embedded: Math.min(i + EMBED_BATCH_SIZE, allChunks.length),
        total: allChunks.length,
        message: `Embedding ${Math.min(i + EMBED_BATCH_SIZE, allChunks.length)}/${allChunks.length} chunks...`,
      });
    }

    // Step 4: Store
    await storeVectors(owner, repo, allChunks, embeddings);

    const stats = getIndexStats(owner, repo);
    sendEvent("complete", {
      message: "Indexing complete!",
      ...stats,
    });
  } catch (err) {
    console.error("Indexing error:", err);

    const errorMessages = {
      REPO_NOT_FOUND: "Repository not found. Make sure the owner and repo name are correct.",
      RATE_LIMIT: "GitHub API rate limit reached. Please try again later or use a GitHub token.",
    };

    sendEvent("error", {
      message: errorMessages[err.message] || `Indexing failed: ${err.message}`,
    });
  } finally {
    activeJobs.delete(jobKey);
    res.end();
  }
}

router.post("/index", handleIndex);

/**
 * GET /api/index/status/:owner/:repo
 * Check if a repo is indexed.
 */
router.get("/index/status/:owner/:repo", async (req, res) => {
  const { owner, repo } = req.params;

  if (isIndexed(owner, repo)) {
    return res.json({ indexed: true, ...getIndexStats(owner, repo) });
  }

  const loaded = await loadFromCache(owner, repo);
  if (loaded) {
    return res.json({ indexed: true, ...getIndexStats(owner, repo) });
  }

  return res.json({ indexed: false });
});

/**
 * POST /api/chat
 * Chat with an indexed repo. Streams SSE response.
 */
router.post("/chat", async (req, res) => {
  const { owner, repo, question, history = [] } = req.body;

  if (!owner || !repo || !question) {
    return res.status(400).json({ error: "owner, repo, and question are required." });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({
      error: "GROQ_API_KEY is not configured. Please set it in server/.env",
    });
  }

  // Check index
  if (!isIndexed(owner, repo)) {
    const loaded = await loadFromCache(owner, repo);
    if (!loaded) {
      return res.status(404).json({
        error: "This repository is not indexed. Please index it first.",
      });
    }
  }

  // Set up SSE
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    // Step 1: Embed the query
    sendEvent("status", { message: "Searching codebase..." });
    const queryEmbedding = await embedText(question);

    // Step 2: Retrieve relevant chunks (reduced to top 5 to fit Groq limit)
    const results = search(owner, repo, queryEmbedding, 5);

    const citedFiles = [...new Set(results.map((r) => r.chunk.filePath))];
    sendEvent("context", {
      message: `Found ${results.length} relevant chunks across ${citedFiles.length} files.`,
      files: citedFiles,
    });

    // Step 3: Stream LLM response
    sendEvent("status", { message: "Generating response..." });

    await streamChat(question, results, history, (chunk) => {
      sendEvent("chunk", { content: chunk });
    });

    sendEvent("done", { message: "Response complete." });
  } catch (err) {
    console.error("Chat error:", err);
    sendEvent("error", { message: err.message || "Failed to generate response." });
  } finally {
    res.end();
  }
});

/**
 * POST /api/reindex
 * Force re-index a repo.
 */
router.post("/reindex", async (req, res) => {
  const { owner, repo } = req.body;

  if (!owner || !repo) {
    return res.status(400).json({ error: "owner and repo are required." });
  }

  await deleteIndex(owner, repo);

  return handleIndex(req, res);
});

export default router;
