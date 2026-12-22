export interface UploadedLocalFile {
  storedName: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
}

export async function uploadFileToLocalStore(file: File): Promise<UploadedLocalFile> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/files", {
    method: "POST",
    body: formData,
  });

  const body = (await res.json().catch(() => ({}))) as {
    file?: UploadedLocalFile;
    error?: string;
  };

  if (!res.ok || !body.file) {
    throw new Error(body.error ?? "Failed to upload file to local server.");
  }

  return body.file;
}

export function isImageFile(nameOrMime?: string): boolean {
  if (!nameOrMime) return false;
  const lower = nameOrMime.toLowerCase();
  return (
    lower.startsWith("image/") ||
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".gif")
  );
}

export function isPdfFile(nameOrMime?: string): boolean {
  if (!nameOrMime) return false;
  const lower = nameOrMime.toLowerCase();
  return lower === "application/pdf" || lower.endsWith(".pdf");
}
