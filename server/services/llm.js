import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const SYSTEM_PROMPT = `You are a knowledgeable code assistant that answers questions about a specific GitHub repository. You have been given relevant code chunks from the repository as context.

RULES:
1. Answer ONLY based on the provided code context. If the context doesn't contain enough information to answer, say so clearly.
2. Always cite the file paths you used to form your answer, using the format: **[filename](path)** — for example: **[auth.js](src/middleware/auth.js)**
3. When showing code, specify the language in the code fence.
4. Be concise but thorough. Explain the "why" not just the "what".
5. If the user asks to generate documentation, base it on the actual code in the context.
6. If multiple files are relevant, reference all of them.`;

/**
 * Stream a chat response with retrieved context.
 * @param {string} question - User's question
 * @param {Array} contextChunks - Retrieved code chunks with scores
 * @param {Array} history - Previous messages [{role, content}]
 * @param {function} onChunk - Callback for each streamed text chunk
 */
export async function streamChat(question, contextChunks, history = [], onChunk) {
  // Build context from retrieved chunks
  const contextText = contextChunks
    .map(
      (item, i) =>
        `--- Chunk ${i + 1} (${item.chunk.filePath}, lines ${item.chunk.startLine}-${item.chunk.endLine}, relevance: ${(item.score * 100).toFixed(1)}%) ---\n${item.chunk.content}`
    )
    .join("\n\n");

  const contextMessage = `Here are the relevant code chunks from the repository:\n\n${contextText}\n\n---\nAnswer the following question based on the code above.`;

  // Build message array
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.slice(-4), // Keep last 4 messages to save tokens for Groq limit
    { role: "user", content: `${contextMessage}\n\nQuestion: ${question}` },
  ];

  try {
    const stream = await client.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages,
      stream: true,
      temperature: 0.3,
      max_tokens: 1024, // Reduced from 4096 to prevent hitting the 6000 TPM limit
    });

    let fullResponse = "";

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        fullResponse += content;
        onChunk(content);
      }
    }

    return fullResponse;
  } catch (err) {
    if (err.status === 429) {
      throw new Error("RATE_LIMIT: Too many requests to Groq API. Please wait and try again.");
    }
    if (err.status === 401) {
      throw new Error("AUTH_ERROR: Invalid Groq API key. Please check your GROQ_API_KEY.");
    }
    throw err;
  }
}
