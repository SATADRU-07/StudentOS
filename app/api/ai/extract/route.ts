import { NextResponse } from "next/server";
import { chunkDocumentText } from "@/lib/ai/chunking";
import { getAiConfig } from "@/lib/ai/config";
import { extractDocumentText } from "@/lib/ai/extract-text";
import { generateEmbedding } from "@/lib/ai/provider";
import { isMissingTableError } from "@/lib/supabase/errors";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const documentId = formData.get("documentId");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File must be between 1 byte and 15 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const extractedText = await extractDocumentText(buffer, file.name, file.type);

    if (!extractedText) {
      return NextResponse.json(
        { error: "No readable text could be extracted from this file (it may be a scanned image PDF)." },
        { status: 422 }
      );
    }

    const chunks = chunkDocumentText(extractedText, 1000, 180);
    const wordCount = extractedText.split(/\s+/).filter(Boolean).length;

    // Optional pgvector persistence when Supabase user session & documentId are present
    let persistedChunks = 0;
    try {
      const supabase = await createServerSupabaseClient();
      const aiCfg = getAiConfig();

      if (supabase && typeof documentId === "string" && documentId.length > 0) {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          const { error: docUpdateErr } = await supabase
            .from("documents")
            .update({
              extracted_text: extractedText,
              word_count: wordCount,
              processing_status: "ready",
              last_viewed_at: new Date().toISOString(),
            } as never)
            .eq("id", documentId)
            .eq("user_id", user.id);

          if (aiCfg.isConfigured && !isMissingTableError(docUpdateErr)) {
            const targetChunks = chunks.slice(0, 40);
            const rows: Record<string, unknown>[] = [];
            for (let i = 0; i < targetChunks.length; i += 8) {
              const batch = targetChunks.slice(i, i + 8);
              const embeddings = await Promise.all(
                batch.map((chunk) => generateEmbedding(chunk.content))
              );
              batch.forEach((chunk, idx) => {
                rows.push({
                  user_id: user.id,
                  document_id: documentId,
                  chunk_index: chunk.index,
                  content: chunk.content,
                  embedding: embeddings[idx],
                  metadata: { filename: file.name, tokenEstimate: chunk.tokenEstimate },
                });
              });
            }
            if (rows.length > 0) {
              await supabase
                .from("document_chunks" as never)
                .delete()
                .eq("document_id", documentId)
                .eq("user_id", user.id);
              const { error: insertErr } = await supabase
                .from("document_chunks" as never)
                .insert(rows as never);
              if (!insertErr) {
                persistedChunks = rows.length;
              }
            }
          }
        }
      }
    } catch {
      // Non-fatal if remote Supabase tables/pgvector are not migrated yet
    }

    return NextResponse.json({
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      wordCount,
      chunkCount: chunks.length,
      persistedChunks,
      extractedText,
      chunks,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to extract document text.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
