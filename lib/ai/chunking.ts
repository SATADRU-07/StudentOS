export interface TextChunk {
  index: number;
  content: string;
  tokenEstimate: number;
}

export function chunkDocumentText(
  text: string,
  chunkSize = 1000,
  overlap = 180
): TextChunk[] {
  const clean = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return [];

  const chunks: TextChunk[] = [];
  let start = 0;
  let index = 0;

  while (start < clean.length) {
    let end = Math.min(clean.length, start + chunkSize);
    if (end < clean.length) {
      const lastParagraph = clean.lastIndexOf("\n\n", end);
      const lastPeriod = clean.lastIndexOf(". ", end);
      const splitAt =
        lastParagraph > start + chunkSize * 0.5
          ? lastParagraph
          : lastPeriod > start + chunkSize * 0.5
          ? lastPeriod + 1
          : end;
      end = splitAt;
    }

    const slice = clean.slice(start, end).trim();
    if (slice.length > 0) {
      chunks.push({
        index,
        content: slice,
        tokenEstimate: Math.ceil(slice.length / 4),
      });
      index += 1;
    }

    if (end >= clean.length) break;
    start = Math.max(start + 1, end - overlap);
  }

  return chunks;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

/**
 * Deterministic keyword-overlap fallback ranking when vector embeddings are
 * unavailable (e.g. before pgvector RPC is applied or API key is absent).
 */
export function lexicalScore(query: string, content: string): number {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
  if (tokens.length === 0) return 0;
  const hay = content.toLowerCase();
  let hits = 0;
  for (const token of tokens) {
    if (hay.includes(token)) hits += 1;
  }
  return hits / tokens.length;
}
