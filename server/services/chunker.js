/**
 * Code-aware chunking service.
 * Splits file contents into meaningful chunks respecting code structure.
 */

const MAX_CHUNK_SIZE = 1500;
const MIN_CHUNK_SIZE = 100;

/**
 * Detect file type from path for appropriate chunking strategy.
 */
function getFileType(filePath) {
  const ext = filePath.split(".").pop().toLowerCase();

  const codeExts = [
    "js", "jsx", "ts", "tsx", "py", "java", "go", "rs", "rb", "php",
    "c", "cpp", "h", "hpp", "cs", "swift", "kt", "scala", "lua",
    "vue", "svelte",
  ];
  const docExts = ["md", "mdx", "rst", "txt", "adoc"];
  const configExts = [
    "json", "yaml", "yml", "toml", "ini", "cfg", "xml", "env",
    "gitignore", "dockerignore", "editorconfig",
  ];

  if (codeExts.includes(ext)) return "code";
  if (docExts.includes(ext)) return "doc";
  if (configExts.includes(ext)) return "config";
  return "code"; // default to code chunking
}

/**
 * Split code files by function/class boundaries.
 */
function chunkCode(content, filePath) {
  const lines = content.split("\n");
  const chunks = [];
  let currentChunk = [];
  let currentSize = 0;
  let startLine = 1;

  // Patterns that indicate new logical blocks
  const blockPatterns = [
    /^(export\s+)?(async\s+)?function\s+/,           // function declarations
    /^(export\s+)?(const|let|var)\s+\w+\s*=\s*(async\s+)?\(/,  // arrow functions
    /^(export\s+)?(const|let|var)\s+\w+\s*=\s*(async\s+)?function/,
    /^(export\s+)?class\s+/,                          // class declarations
    /^(export\s+)?interface\s+/,                      // TS interfaces
    /^(export\s+)?type\s+/,                           // TS types
    /^(export\s+)?enum\s+/,                           // TS enums
    /^def\s+/,                                        // Python functions
    /^class\s+/,                                      // Python classes
    /^(pub\s+)?(fn|struct|impl|trait|enum)\s+/,       // Rust
    /^func\s+/,                                       // Go
    /^(public|private|protected)\s.+(class|void|int|string|bool|static)/i, // Java/C#
    /^(router|app)\.(get|post|put|delete|patch|use)\(/,  // Express routes
  ];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmedLine = line.trimStart();

    const isBlockStart = blockPatterns.some((p) => p.test(trimmedLine));

    if (isBlockStart && currentSize > MIN_CHUNK_SIZE) {
      // Save current chunk and start new one
      chunks.push({
        content: currentChunk.join("\n"),
        startLine,
        endLine: i,
      });
      currentChunk = [line];
      currentSize = line.length;
      startLine = i + 1;
    } else {
      currentChunk.push(line);
      currentSize += line.length + 1;
    }

    // Force split if chunk is too large
    if (currentSize >= MAX_CHUNK_SIZE && currentChunk.length > 0) {
      chunks.push({
        content: currentChunk.join("\n"),
        startLine,
        endLine: i + 1,
      });
      currentChunk = [];
      currentSize = 0;
      startLine = i + 2;
    }
  }

  // Remaining content
  if (currentChunk.length > 0 && currentSize >= MIN_CHUNK_SIZE) {
    chunks.push({
      content: currentChunk.join("\n"),
      startLine,
      endLine: lines.length,
    });
  } else if (currentChunk.length > 0 && chunks.length > 0) {
    // Merge small remainder with last chunk
    const last = chunks[chunks.length - 1];
    last.content += "\n" + currentChunk.join("\n");
    last.endLine = lines.length;
  } else if (currentChunk.length > 0) {
    chunks.push({
      content: currentChunk.join("\n"),
      startLine,
      endLine: lines.length,
    });
  }

  return chunks;
}

/**
 * Split markdown/doc files by headings.
 */
function chunkDocs(content) {
  const sections = content.split(/(?=^#{1,3}\s)/m);
  const chunks = [];
  let lineOffset = 1;

  for (const section of sections) {
    const trimmed = section.trim();
    if (!trimmed || trimmed.length < MIN_CHUNK_SIZE) {
      if (chunks.length > 0) {
        chunks[chunks.length - 1].content += "\n\n" + trimmed;
      } else if (trimmed) {
        chunks.push({
          content: trimmed,
          startLine: lineOffset,
          endLine: lineOffset + trimmed.split("\n").length - 1,
        });
      }
    } else if (trimmed.length > MAX_CHUNK_SIZE) {
      // Split large sections by paragraphs
      const paragraphs = trimmed.split(/\n\n+/);
      let currentChunk = "";
      for (const para of paragraphs) {
        if ((currentChunk + para).length > MAX_CHUNK_SIZE && currentChunk) {
          chunks.push({
            content: currentChunk.trim(),
            startLine: lineOffset,
            endLine: lineOffset + currentChunk.split("\n").length - 1,
          });
          lineOffset += currentChunk.split("\n").length;
          currentChunk = para;
        } else {
          currentChunk += (currentChunk ? "\n\n" : "") + para;
        }
      }
      if (currentChunk.trim()) {
        chunks.push({
          content: currentChunk.trim(),
          startLine: lineOffset,
          endLine: lineOffset + currentChunk.split("\n").length - 1,
        });
      }
    } else {
      chunks.push({
        content: trimmed,
        startLine: lineOffset,
        endLine: lineOffset + trimmed.split("\n").length - 1,
      });
    }
    lineOffset += section.split("\n").length;
  }

  return chunks;
}

/**
 * Split config/generic files by logical blocks.
 */
function chunkConfig(content) {
  if (content.length <= MAX_CHUNK_SIZE) {
    return [{ content, startLine: 1, endLine: content.split("\n").length }];
  }

  // Split by double newlines
  const blocks = content.split(/\n\n+/);
  const chunks = [];
  let currentChunk = "";
  let lineOffset = 1;

  for (const block of blocks) {
    if ((currentChunk + block).length > MAX_CHUNK_SIZE && currentChunk) {
      chunks.push({
        content: currentChunk.trim(),
        startLine: lineOffset,
        endLine: lineOffset + currentChunk.split("\n").length - 1,
      });
      lineOffset += currentChunk.split("\n").length;
      currentChunk = block;
    } else {
      currentChunk += (currentChunk ? "\n\n" : "") + block;
    }
  }

  if (currentChunk.trim()) {
    chunks.push({
      content: currentChunk.trim(),
      startLine: lineOffset,
      endLine: lineOffset + currentChunk.split("\n").length - 1,
    });
  }

  return chunks;
}

/**
 * Main chunking function.
 * Returns array of { filePath, repoFullName, chunkIndex, content, startLine, endLine }
 */
export function chunkFile(filePath, content, repoFullName) {
  const fileType = getFileType(filePath);

  let rawChunks;
  switch (fileType) {
    case "code":
      rawChunks = chunkCode(content, filePath);
      break;
    case "doc":
      rawChunks = chunkDocs(content);
      break;
    case "config":
      rawChunks = chunkConfig(content);
      break;
    default:
      rawChunks = chunkCode(content, filePath);
  }

  return rawChunks.map((chunk, index) => ({
    filePath,
    repoFullName,
    chunkIndex: index,
    content: chunk.content,
    startLine: chunk.startLine,
    endLine: chunk.endLine,
  }));
}
