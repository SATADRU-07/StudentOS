import { NextResponse } from "next/server";
import { getAiConfig, getAiNotConfiguredMessage } from "@/lib/ai/config";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function GET() {
  const cfg = getAiConfig();
  return NextResponse.json({
    configured: cfg.isConfigured,
    provider: cfg.provider,
    chatModel: cfg.chatModel || null,
    embeddingModel: cfg.embeddingModel || null,
    supabaseConfigured: isSupabaseConfigured(),
    message: cfg.isConfigured ? null : getAiNotConfiguredMessage(),
  });
}
