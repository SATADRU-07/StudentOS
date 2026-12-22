import "server-only";

export type AiProviderName = "gemini" | "openai" | "none";

export interface AiProviderConfig {
  provider: AiProviderName;
  apiKey: string;
  chatModel: string;
  embeddingModel: string;
  isConfigured: boolean;
}

export function getAiConfig(): AiProviderConfig {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const openaiKey = process.env.OPENAI_API_KEY?.trim() ?? "";

  if (geminiKey.length > 10) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      chatModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
      embeddingModel: process.env.GEMINI_EMBEDDING_MODEL?.trim() || "gemini-embedding-001",
      isConfigured: true,
    };
  }

  if (openaiKey.length > 10) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      chatModel: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
      embeddingModel: process.env.OPENAI_EMBEDDING_MODEL?.trim() || "text-embedding-3-small",
      isConfigured: true,
    };
  }

  return {
    provider: "none",
    apiKey: "",
    chatModel: "",
    embeddingModel: "",
    isConfigured: false,
  };
}

export function getAiNotConfiguredMessage(): string {
  return "No AI provider key is configured on the server. Add GEMINI_API_KEY or OPENAI_API_KEY to .env.local and restart the dev server to enable live AI generation, streaming chat, and RAG embeddings.";
}
