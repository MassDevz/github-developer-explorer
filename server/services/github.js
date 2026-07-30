/**
 * GitHub API Service
 * Fetches repo file tree and contents, filtering out irrelevant files.
 */

const GITHUB_API = "https://api.github.com";

// Files/dirs to skip
const IGNORE_PATTERNS = [
  /^\.git\//,
  /node_modules\//,
  /\.next\//,
  /dist\//,
  /build\//,
  /out\//,
  /\.cache\//,
  /vendor\//,
  /\.vscode\//,
  /\.idea\//,
  /__pycache__\//,
  /\.DS_Store/,
  /thumbs\.db/i,
];

const IGNORE_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".bmp", ".ico", ".svg", ".webp", ".avif",
  ".mp4", ".mp3", ".wav", ".ogg", ".webm", ".avi", ".mov",
  ".zip", ".tar", ".gz", ".rar", ".7z", ".bz2",
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".woff", ".woff2", ".ttf", ".eot", ".otf",
  ".exe", ".dll", ".so", ".dylib", ".bin", ".dat",
  ".lock", ".min.js", ".min.css", ".map",
  ".pyc", ".pyo", ".class", ".o", ".obj",
  ".db", ".sqlite", ".sqlite3",
]);

const LOCKFILES = new Set([
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb",
  "Gemfile.lock", "Pipfile.lock", "poetry.lock", "composer.lock",
  "Cargo.lock", "go.sum",
]);

const MAX_FILES = 500;
const MAX_FILE_SIZE = 100 * 1024; // 100KB

function getHeaders() {
  const headers = { Accept: "application/vnd.github.v3+json" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

function shouldSkipFile(path) {
  if (IGNORE_PATTERNS.some((p) => p.test(path))) return true;

  const basename = path.split("/").pop();
  if (LOCKFILES.has(basename)) return true;

  const ext = "." + basename.split(".").pop().toLowerCase();
  if (basename.includes(".") && IGNORE_EXTENSIONS.has(ext)) return true;

  return false;
}

/**
 * Get the default branch of a repo.
 */
async function getDefaultBranch(owner, repo) {
  const res = await fetch(`${GITHUB_API}/repos/${owner}/${repo}`, {
    headers: getHeaders(),
  });

  if (res.status === 404) throw new Error("REPO_NOT_FOUND");
  if (res.status === 403) throw new Error("RATE_LIMIT");
  if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);

  const data = await res.json();
  return data.default_branch;
}

/**
 * Fetch the full file tree of a repo recursively.
 * Returns filtered list of source files.
 */
export async function fetchRepoTree(owner, repo) {
  const branch = await getDefaultBranch(owner, repo);

  const res = await fetch(
    `${GITHUB_API}/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`,
    { headers: getHeaders() }
  );

  if (res.status === 403) throw new Error("RATE_LIMIT");
  if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);

  const data = await res.json();

  if (data.truncated) {
    console.warn(`⚠️ Repo tree truncated for ${owner}/${repo} — very large repo.`);
  }

  // Filter to blobs (files) only, skip ignored
  const files = data.tree
    .filter((item) => item.type === "blob" && !shouldSkipFile(item.path))
    .filter((item) => item.size <= MAX_FILE_SIZE);

  return {
    files,
    totalFiles: files.length,
    truncated: data.truncated || false,
    tooLarge: files.length > MAX_FILES,
  };
}

/**
 * Fetch file contents in batches.
 * Yields { path, content } for each file.
 */
export async function* fetchFileContents(owner, repo, files, onProgress) {
  const filesToFetch = files.slice(0, MAX_FILES);
  let fetched = 0;

  for (const file of filesToFetch) {
    try {
      const res = await fetch(
        `${GITHUB_API}/repos/${owner}/${repo}/contents/${file.path}`,
        { headers: getHeaders() }
      );

      if (!res.ok) {
        console.warn(`Skipping ${file.path}: HTTP ${res.status}`);
        fetched++;
        if (onProgress) onProgress(fetched, filesToFetch.length, file.path);
        continue;
      }

      const data = await res.json();

      if (data.encoding === "base64" && data.content) {
        const content = Buffer.from(data.content, "base64").toString("utf-8");

        // Skip binary-looking content
        if (content.includes("\0")) {
          fetched++;
          if (onProgress) onProgress(fetched, filesToFetch.length, file.path);
          continue;
        }

        yield { path: file.path, content };
      }
    } catch (err) {
      console.warn(`Error fetching ${file.path}:`, err.message);
    }

    fetched++;
    if (onProgress) onProgress(fetched, filesToFetch.length, file.path);

    // Small delay to respect rate limits
    if (fetched % 10 === 0) {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
}
