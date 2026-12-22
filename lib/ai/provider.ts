import "server-only";

import { getAiConfig, getAiNotConfiguredMessage } from "@/lib/ai/config";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

function extractGeminiPartsText(parts?: GeminiPart[]): string {
  if (!Array.isArray(parts)) return "";
  return parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text ?? "")
    .join("");
}

export function parseJsonResponse<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  const cfg = getAiConfig();
  if (!cfg.isConfigured) return null;

  const trimmed = text.slice(0, 8000);

  if (cfg.provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${cfg.embeddingModel}:embedContent?key=${cfg.apiKey}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text: trimmed }] },
        outputDimensionality: 768,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { embedding?: { values?: number[] } };
    return data.embedding?.values ?? null;
  }

  const res = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.embeddingModel,
      input: trimmed,
      dimensions: 768,
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { data?: { embedding?: number[] }[] };
  return data.data?.[0]?.embedding ?? null;
}

export async function generateAiText(input: {
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
}): Promise<string> {
  const cfg = getAiConfig();
  if (!cfg.isConfigured) {
    throw new Error(getAiNotConfiguredMessage());
  }

  if (cfg.provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${cfg.chatModel}:generateContent?key=${cfg.apiKey}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: input.systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: input.userPrompt }] }],
        generationConfig: input.jsonMode
          ? {
              responseMimeType: "application/json",
              temperature: 0.4,
              thinkingConfig: { thinkingLevel: "MINIMAL" },
            }
          : { temperature: 0.5 },
      }),
    });
    if (!res.ok) {
      if (res.status === 429) {
        throw new Error(
          "Gemini API rate/quota limit reached (429). Please wait or update GEMINI_API_KEY in .env.local."
        );
      }
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`Gemini API error (${res.status}): ${errText}`);
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: GeminiPart[] } }[];
    };
    const text = extractGeminiPartsText(data.candidates?.[0]?.content?.parts).trim();
    if (!text) throw new Error("Gemini returned an empty response.");
    return text;
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.chatModel,
      temperature: input.jsonMode ? 0.35 : 0.5,
      response_format: input.jsonMode ? { type: "json_object" } : undefined,
      messages: [
        { role: "system", content: input.systemPrompt },
        { role: "user", content: input.userPrompt },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`OpenAI API error (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("OpenAI returned an empty response.");
  return text;
}

export async function extractTextWithVision(input: {
  buffer: Buffer;
  mimeType: string;
  filename: string;
  systemPrompt?: string;
  prompt?: string;
  jsonMode?: boolean;
}): Promise<string> {
  const cfg = getAiConfig();
  if (!cfg.isConfigured) {
    throw new Error(
      `OCR/Vision extraction for ${input.filename} requires GEMINI_API_KEY or OPENAI_API_KEY in .env.local.`
    );
  }

  const base64Data = input.buffer.toString("base64");
  const instruction =
    input.prompt ??
    "Extract and transcribe ALL readable text from this file accurately in clean plain text / Markdown. Preserve headings, tables, schedules, bullet points, formulas, and code. If it contains diagrams or handwritten notes, transcribe all text and briefly describe key visual labels. Do not add introductory chatter.";

  if (cfg.provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${cfg.chatModel}:generateContent?key=${cfg.apiKey}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        ...(input.systemPrompt
          ? { systemInstruction: { parts: [{ text: input.systemPrompt }] } }
          : {}),
        contents: [
          {
            role: "user",
            parts: [
              { text: instruction },
              {
                inlineData: {
                  mimeType: input.mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: input.jsonMode
          ? {
              responseMimeType: "application/json",
              temperature: 0.1,
              maxOutputTokens: 8192,
              thinkingConfig: { thinkingLevel: "MINIMAL" },
            }
          : {
              temperature: 0.1,
              maxOutputTokens: 8192,
              thinkingConfig: { thinkingLevel: "MINIMAL" },
            },
      }),
    });

    if (!res.ok) {
      if (res.status === 429) {
        throw new Error(
          "Gemini API rate/quota limit reached (429). Please wait or update GEMINI_API_KEY in .env.local."
        );
      }
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`Gemini Vision error (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: GeminiPart[] } }[];
    };
    const text = extractGeminiPartsText(data.candidates?.[0]?.content?.parts).trim();
    return text;
  }

  if (!input.mimeType.startsWith("image/")) {
    throw new Error(
      "Scanned PDF OCR requires GEMINI_API_KEY (OpenAI fallback only supports image OCR here)."
    );
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.chatModel,
      temperature: 0.1,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: instruction },
            {
              type: "image_url",
              image_url: { url: `data:${input.mimeType};base64,${base64Data}` },
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`OpenAI Vision error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return (data.choices?.[0]?.message?.content ?? "").trim();
}

export async function createAiTextStream(input: {
  systemPrompt: string;
  messages: ChatTurn[];
}): Promise<ReadableStream<Uint8Array>> {
  const cfg = getAiConfig();
  if (!cfg.isConfigured) {
    throw new Error(getAiNotConfiguredMessage());
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  if (cfg.provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${cfg.chatModel}:streamGenerateContent?alt=sse&key=${cfg.apiKey}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: input.systemPrompt }] },
        contents: input.messages.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        generationConfig: { temperature: 0.5 },
      }),
    });
    if (!res.ok || !res.body) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`Gemini stream error (${res.status}): ${errText}`);
    }

    const reader = res.body.getReader();
    return new ReadableStream<Uint8Array>({
      async start(controller) {
        let buffer = "";
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const payload = trimmed.slice(5).trim();
              if (!payload || payload === "[DONE]") continue;
              try {
                const parsed = JSON.parse(payload) as {
                  candidates?: { content?: { parts?: GeminiPart[] } }[];
                };
                const chunk = extractGeminiPartsText(parsed.candidates?.[0]?.content?.parts);
                if (chunk) controller.enqueue(encoder.encode(chunk));
              } catch {
                // Skip malformed SSE partial frame
              }
            }
          }
        } finally {
          controller.close();
        }
      },
    });
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.chatModel,
      stream: true,
      temperature: 0.5,
      messages: [
        { role: "system", content: input.systemPrompt },
        ...input.messages,
      ],
    }),
  });
  if (!res.ok || !res.body) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`OpenAI stream error (${res.status}): ${errText}`);
  }

  const reader = res.body.getReader();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const payload = trimmed.slice(5).trim();
            if (!payload || payload === "[DONE]") continue;
            try {
              const parsed = JSON.parse(payload) as {
                choices?: { delta?: { content?: string } }[];
              };
              const chunk = parsed.choices?.[0]?.delta?.content;
              if (chunk) controller.enqueue(encoder.encode(chunk));
            } catch {
              // Skip incomplete SSE line
            }
          }
        }
      } finally {
        controller.close();
      }
    },
  });
}
