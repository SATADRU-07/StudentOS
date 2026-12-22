import "server-only";

import JSZip from "jszip";
import mammoth from "mammoth";
import { getAiConfig } from "@/lib/ai/config";
import { extractTextWithVision } from "@/lib/ai/provider";

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

function resolveImageMimeType(filename: string, mimeType: string): string | null {
  const lower = filename.toLowerCase();
  for (const [ext, resolved] of Object.entries(IMAGE_MIME_BY_EXT)) {
    if (lower.endsWith(ext)) return resolved;
  }
  if (mimeType && mimeType.startsWith("image/") && !mimeType.includes("svg")) {
    return mimeType;
  }
  return null;
}

function stripPdfPageMarkers(text: string): string {
  return text.replace(/--\s*\d+\s+of\s+\d+\s*--/gi, "").trim();
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function extractPptxText(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      const numB = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      return numA - numB;
    });

  const sections: string[] = [];
  for (const slidePath of slideFiles) {
    const xml = await zip.files[slidePath].async("string");
    const slideNum = slidePath.match(/slide(\d+)\.xml/i)?.[1] ?? "?";
    const matches = Array.from(xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)).map(
      (m) => decodeXmlEntities(m[1]).trim()
    );
    const body = matches.filter(Boolean).join(" ");
    if (body) {
      sections.push(`Slide ${slideNum}:\n${body}`);
    }
  }
  return sections.join("\n\n");
}

async function parsePdfWithLibrary(buffer: Buffer): Promise<{ text: string; pageCount: number }> {
  const pdfModule = await import("pdf-parse");
  const pdfParse = pdfModule as unknown as {
    default?: (buf: Buffer) => Promise<{ text: string; numpages?: number }>;
    PDFParse?: new (opts: { data: Buffer }) => {
      getText: () => Promise<{ text: string; total?: number }>;
      destroy?: () => Promise<void>;
    };
  };

  if (typeof pdfParse.default === "function") {
    const parsed = await pdfParse.default(buffer);
    return {
      text: (parsed.text ?? "").trim(),
      pageCount: parsed.numpages ?? 1,
    };
  }
  if (typeof pdfParse.PDFParse === "function") {
    const instance = new pdfParse.PDFParse({ data: buffer });
    try {
      const parsed = await instance.getText();
      return {
        text: (parsed.text ?? "").trim(),
        pageCount: parsed.total ?? 1,
      };
    } finally {
      await instance.destroy?.().catch(() => {});
    }
  }
  throw new Error("PDF parser module did not expose a readable parser.");
}

export async function extractDocumentText(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<string> {
  const lower = filename.toLowerCase();

  if (
    lower.endsWith(".txt") ||
    lower.endsWith(".md") ||
    lower.endsWith(".csv") ||
    mimeType.startsWith("text/")
  ) {
    return buffer.toString("utf8").trim();
  }

  if (
    lower.endsWith(".docx") ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  }

  if (
    lower.endsWith(".pptx") ||
    mimeType === "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  ) {
    return (await extractPptxText(buffer)).trim();
  }

  const imageMime = resolveImageMimeType(filename, mimeType);
  if (imageMime) {
    return extractTextWithVision({
      buffer,
      mimeType: imageMime,
      filename,
    });
  }

  if (lower.endsWith(".pdf") || mimeType === "application/pdf") {
    let parsedText = "";
    let pageCount = 1;
    let parseErr: unknown = null;
    try {
      const parsed = await parsePdfWithLibrary(buffer);
      parsedText = parsed.text;
      pageCount = Math.max(1, parsed.pageCount);
    } catch (err) {
      parseErr = err;
    }

    const meaningfulText = stripPdfPageMarkers(parsedText);
    const minExpectedChars = Math.min(200, Math.max(12, pageCount * 35));
    if (meaningfulText.length >= minExpectedChars) {
      return meaningfulText;
    }

    // Scanned, sparse, or image-heavy PDF (or pdf-parse failure): use Gemini multimodal PDF reader
    const aiCfg = getAiConfig();
    if (aiCfg.isConfigured && aiCfg.provider === "gemini") {
      const visionText = await extractTextWithVision({
        buffer,
        mimeType: "application/pdf",
        filename,
      });
      if (visionText) return visionText;
    }

    if (meaningfulText.length > 0) {
      return meaningfulText;
    }
    if (parseErr) {
      throw parseErr instanceof Error ? parseErr : new Error("Failed to parse PDF file.");
    }
    return "";
  }

  throw new Error(
    `Unsupported file format (${filename}). Supported formats: PDF, PNG, JPG, WEBP, DOCX, PPTX, TXT, MD, CSV.`
  );
}
