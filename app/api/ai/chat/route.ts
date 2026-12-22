import { NextResponse } from "next/server";
import { z } from "zod";
import { lexicalScore } from "@/lib/ai/chunking";
import { getAiConfig, getAiNotConfiguredMessage } from "@/lib/ai/config";
import { createAiTextStream, generateEmbedding } from "@/lib/ai/provider";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(16000),
      })
    )
    .min(1)
    .max(40),
  documentContexts: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        chunks: z.array(z.string()).default([]),
        text: z.string().optional(),
      })
    )
    .optional(),
  documentIds: z.array(z.string()).optional(),
});

export async function POST(request: Request) {
  const cfg = getAiConfig();
  if (!cfg.isConfigured) {
    return NextResponse.json(
      { error: getAiNotConfiguredMessage(), code: "AI_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const raw: unknown = await request.json().catch(() => null);
  const parsed = chatRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid chat request." },
      { status: 400 }
    );
  }

  const latestQuestion =
    [...parsed.data.messages].reverse().find((m) => m.role === "user")?.content ?? "";

  const citations: { source: string; excerpt: string }[] = [];

  // 1. Try pgvector similarity search when Supabase user session exists and no inline documentContexts were supplied
  const hasInlineContexts = Boolean(parsed.data.documentContexts?.length);
  const supabase = hasInlineContexts ? null : await createServerSupabaseClient();
  if (supabase && latestQuestion) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const queryEmbedding = await generateEmbedding(latestQuestion);
      if (queryEmbedding) {
        const { data: matches } = await (supabase as unknown as {
          rpc: (
            fn: string,
            args: Record<string, unknown>
          ) => Promise<{
            data: { content: string; metadata?: { filename?: string } }[] | null;
          }>;
        }).rpc("match_document_chunks", {
          query_embedding: queryEmbedding,
          match_count: 5,
          filter_doc_ids:
            parsed.data.documentIds && parsed.data.documentIds.length > 0
              ? parsed.data.documentIds
              : null,
        });

        if (matches && matches.length > 0) {
          matches.forEach((m) => {
            citations.push({
              source: m.metadata?.filename ?? "Uploaded Document",
              excerpt: m.content.slice(0, 1200),
            });
          });
        }
      }
    }
  }

  // 2. Supplement with RAG chunk retrieval over uploaded documentContexts passed in request
  if (citations.length === 0 && parsed.data.documentContexts?.length) {
    const scored: { source: string; excerpt: string; score: number }[] = [];
    for (const doc of parsed.data.documentContexts) {
      const chunkList =
        doc.chunks.length > 0
          ? doc.chunks
          : doc.text
          ? [doc.text.slice(0, 1600)]
          : [];
      for (const ch of chunkList) {
        scored.push({
          source: doc.name,
          excerpt: ch.slice(0, 1400),
          score: lexicalScore(latestQuestion, ch),
        });
      }
    }
    scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .forEach((item) => {
        citations.push({ source: item.source, excerpt: item.excerpt });
      });
  }

  const contextBlock =
    citations.length > 0
      ? `\n\nRetrieved document excerpts (cite source filename when answering):\n${citations
          .map((c, idx) => `[${idx + 1}] Source: ${c.source}\n${c.excerpt}`)
          .join("\n\n---\n\n")}`
      : "";

  const systemPrompt = `You are StudentOS AI Study Assistant, an accurate, concise academic tutor for college students.
Format answers using clean Markdown (headings, bullet lists, tables, and fenced code blocks where helpful).
When document excerpts are provided, ground your answer in those excerpts and cite the source filename inline (e.g., [Source: notes.pdf]). If something is not covered in the provided excerpts, state that clearly instead of inventing facts.${contextBlock}`;

  try {
    const stream = await createAiTextStream({
      systemPrompt,
      messages: parsed.data.messages,
    });

    const headerCitations = encodeURIComponent(
      JSON.stringify(citations.map((c) => c.source).filter((v, i, a) => a.indexOf(v) === i))
    );

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-StudentOS-Sources": headerCitations,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Streaming AI request failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
