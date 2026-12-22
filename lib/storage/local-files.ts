import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const LOCAL_UPLOAD_MAX_BYTES = 15 * 1024 * 1024; // 15 MB

const UPLOAD_DIR = path.join(process.cwd(), ".studentos-uploads");

const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".zip": "application/zip",
};

const ALLOWED_EXTS = new Set(Object.keys(MIME_BY_EXT));

export function inferMimeType(filename: string, providedType?: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (MIME_BY_EXT[ext]) return MIME_BY_EXT[ext];
  if (providedType && providedType !== "application/octet-stream") {
    return providedType;
  }
  return "application/octet-stream";
}

function sanitizeStoredName(raw: string): string {
  const base = path.basename(raw).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base || `file_${Date.now()}`;
}

export function isValidStoredName(name: string): boolean {
  return Boolean(name) && !name.includes("..") && /^[a-zA-Z0-9._-]+$/.test(name);
}

export async function saveLocalFile(file: File): Promise<{
  storedName: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
}> {
  if (file.size <= 0 || file.size > LOCAL_UPLOAD_MAX_BYTES) {
    throw new Error("File must be between 1 byte and 15 MB.");
  }

  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXTS.has(ext) && !file.type.startsWith("image/") && file.type !== "application/pdf") {
    throw new Error(`Unsupported file type (${file.name}).`);
  }

  await mkdir(UPLOAD_DIR, { recursive: true });

  const safeBase = sanitizeStoredName(file.name);
  const storedName = `${Date.now()}-${randomUUID().slice(0, 8)}_${safeBase}`;
  const targetPath = path.join(UPLOAD_DIR, storedName);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(targetPath, buffer);

  const mimeType = inferMimeType(file.name, file.type);
  return {
    storedName,
    name: file.name,
    mimeType,
    sizeBytes: file.size,
    url: `/api/files/${encodeURIComponent(storedName)}`,
  };
}

export async function readLocalFile(storedName: string): Promise<{
  buffer: Buffer;
  mimeType: string;
  filename: string;
} | null> {
  if (!isValidStoredName(storedName)) return null;
  const targetPath = path.join(UPLOAD_DIR, storedName);
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(path.resolve(UPLOAD_DIR) + path.sep)) {
    return null;
  }

  try {
    const buffer = await readFile(resolved);
    const underscoreIdx = storedName.indexOf("_");
    const originalName = underscoreIdx >= 0 ? storedName.slice(underscoreIdx + 1) : storedName;
    return {
      buffer,
      mimeType: inferMimeType(originalName),
      filename: originalName,
    };
  } catch {
    return null;
  }
}

export async function deleteLocalFile(storedName: string): Promise<boolean> {
  if (!isValidStoredName(storedName)) return false;
  const targetPath = path.join(UPLOAD_DIR, storedName);
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(path.resolve(UPLOAD_DIR) + path.sep)) {
    return false;
  }
  try {
    await unlink(resolved);
    return true;
  } catch {
    return false;
  }
}
