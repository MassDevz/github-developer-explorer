/**
 * Frontend API service for the GitHub Repository Chat feature.
 * Communicates with the Express backend via fetch + SSE.
 */

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

/**
 * Check if a repo is already indexed.
 */
export async function checkIndexStatus(owner, repo) {
  const res = await fetch(`${API_URL}/api/index/status/${owner}/${repo}`);
  if (!res.ok) throw new Error("Failed to check index status.");
  return res.json();
}

/**
 * Index a repository with SSE progress streaming.
 * @param {string} owner
 * @param {string} repo
 * @param {object} callbacks - { onStatus, onProgress, onWarning, onComplete, onError }
 * @param {boolean} force - whether to force re-index
 * @returns {function} abort function
 */
export function indexRepo(owner, repo, callbacks, force = false) {
  const controller = new AbortController();

  (async () => {
    try {
      const endpoint = force ? "/api/reindex" : "/api/index";
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner, repo }),
        signal: controller.signal,
      });

      // If JSON response (already indexed)
      const contentType = res.headers.get("Content-Type") || "";
      if (contentType.includes("application/json")) {
        const data = await res.json();
        if (data.status === "already_indexed") {
          callbacks.onComplete?.(data);
          return;
        }
        if (data.error) {
          callbacks.onError?.(data.error);
          return;
        }
      }

      // SSE stream
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        let eventType = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            eventType = line.slice(7);
          } else if (line.startsWith("data: ")) {
            const data = JSON.parse(line.slice(6));
            switch (eventType) {
              case "status":
                callbacks.onStatus?.(data);
                break;
              case "progress":
                callbacks.onProgress?.(data);
                break;
              case "warning":
                callbacks.onWarning?.(data);
                break;
              case "complete":
                callbacks.onComplete?.(data);
                break;
              case "error":
                callbacks.onError?.(data.message);
                break;
            }
          }
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        callbacks.onError?.(err.message || "Connection failed. Is the backend running?");
      }
    }
  })();

  return () => controller.abort();
}

/**
 * Chat with an indexed repo via SSE streaming.
 * @param {string} owner
 * @param {string} repo
 * @param {string} question
 * @param {Array} history
 * @param {object} callbacks - { onStatus, onContext, onChunk, onDone, onError }
 * @returns {function} abort function
 */
export function chatWithRepo(owner, repo, question, history, callbacks) {
  const controller = new AbortController();

  (async () => {
    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner, repo, question, history }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        callbacks.onError?.(errorData.error || `Server error: ${res.status}`);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        let eventType = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            eventType = line.slice(7);
          } else if (line.startsWith("data: ")) {
            const data = JSON.parse(line.slice(6));
            switch (eventType) {
              case "status":
                callbacks.onStatus?.(data);
                break;
              case "context":
                callbacks.onContext?.(data);
                break;
              case "chunk":
                callbacks.onChunk?.(data.content);
                break;
              case "done":
                callbacks.onDone?.(data);
                break;
              case "error":
                callbacks.onError?.(data.message);
                break;
            }
          }
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        callbacks.onError?.(err.message || "Connection failed. Is the backend running?");
      }
    }
  })();

  return () => controller.abort();
}
