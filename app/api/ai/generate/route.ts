import { NextResponse } from "next/server";
import { z } from "zod";
import { getAiConfig, getAiNotConfiguredMessage } from "@/lib/ai/config";
import { generateAiText, parseJsonResponse } from "@/lib/ai/provider";

const generateSchema = z.object({
  mode: z.enum([
    "summary",
    "topics",
    "explain",
    "exam_notes",
    "revision_sheet",
    "quiz",
    "flashcards",
    "daily_plan",
    "weekly_plan",
    "dsa_checkpoints",
  ]),
  sourceText: z.string().trim().min(10, "Provide at least 10 characters of topic or document text.").max(60000),
  title: z.string().trim().max(120).optional(),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).default("Medium"),
  count: z.number().int().min(1).max(20).default(5),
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
  const parsed = generateSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid generation request." },
      { status: 400 }
    );
  }

  const { mode, sourceText, title, difficulty, count } = parsed.data;
  const trimmedSource = sourceText.slice(0, 28000);

  try {
    if (mode === "quiz") {
      const jsonText = await generateAiText({
        jsonMode: true,
        systemPrompt:
          "You generate university-level academic quizzes as strict JSON only with no markdown fences.",
        userPrompt: `Create ${count} quiz questions at ${difficulty} difficulty from the source content below. Mix question types across: "mcq", "true_false", "fill_blank", and "short_answer".
Return strictly JSON matching this exact schema:
{
  "title": "Short quiz title",
  "questions": [
    {
      "id": "q1",
      "type": "mcq" | "true_false" | "fill_blank" | "short_answer",
      "question": "Question prompt",
      "options": ["A", "B", "C", "D"],
      "answer": "Exact correct answer",
      "explanation": "Concise explanation"
    }
  ]
}
For "true_false", options must be ["True", "False"]. For "fill_blank" and "short_answer", options can be [].

Source Title: ${title ?? "Study Material"}
Source Content:
${trimmedSource}`,
      });

      const data = parseJsonResponse<{
        title?: string;
        questions?: unknown[];
      }>(jsonText);
      return NextResponse.json({ quiz: data });
    }

    if (mode === "flashcards") {
      const jsonText = await generateAiText({
        jsonMode: true,
        systemPrompt:
          "You generate concise active-recall study flashcards as strict JSON only with no markdown fences.",
        userPrompt: `Generate ${count} high-retention flashcards from the content below.
Return strictly JSON matching:
{
  "deckTitle": "Short deck title",
  "cards": [
    { "front": "Clear question or term", "back": "Concise, accurate answer" }
  ]
}

Source Title: ${title ?? "Study Material"}
Source Content:
${trimmedSource}`,
      });

      const data = parseJsonResponse<{
        deckTitle?: string;
        cards?: { front: string; back: string }[];
      }>(jsonText);
      return NextResponse.json({ flashcards: data });
    }

    if (mode === "dsa_checkpoints") {
      const jsonText = await generateAiText({
        jsonMode: true,
        systemPrompt:
          "You generate structured DSA interview preparation checkpoints as strict JSON only with no markdown fences.",
        userPrompt: `Create ${count} sequential, actionable DSA learning checkpoints based on the student's target and current solved/logged problems below.
Return strictly JSON matching:
{
  "checkpoints": [
    {
      "id": "cp1",
      "title": "Short milestone title",
      "topic": "DSA pattern (e.g. Sliding Window, Graphs, DP)",
      "targetCount": 8,
      "keyProblems": ["Two Sum", "Best Time to Buy and Sell Stock"],
      "tip": "Concise study & pattern recognition tip"
    }
  ]
}

Target / Context: ${title ?? "DSA Interview Preparation"}
Details:
${trimmedSource}`,
      });

      const data = parseJsonResponse<{ checkpoints?: unknown[] }>(jsonText);
      return NextResponse.json({ checkpoints: data.checkpoints ?? [] });
    }

    const modeInstructions: Record<
      | "summary"
      | "topics"
      | "explain"
      | "exam_notes"
      | "revision_sheet"
      | "daily_plan"
      | "weekly_plan",
      string
    > = {
      summary:
        "Produce a crisp executive summary followed by chapter/section-by-section bullet points in clean Markdown.",
      topics:
        "Extract and organize: (1) Important Topics, (2) Key Definitions, and (3) Important Formulas/Equations in clean Markdown.",
      explain:
        "Explain the complex concepts simply using plain language, intuitive analogies, and concrete worked examples in clean Markdown.",
      exam_notes:
        "Create structured exam-oriented notes with high-yield headings, definitions, comparisons, edge cases, and likely exam questions in clean Markdown.",
      revision_sheet:
        "Build a compact one-page last-minute revision cheat sheet with bullet takeaways, formulas, mnemonics, and rapid-fire review prompts in clean Markdown.",
      daily_plan:
        "Generate a realistic, time-blocked TODAY study plan in Markdown based strictly on the student's tasks, deadlines, exams, and available study hours, including short breaks.",
      weekly_plan:
        "Generate a balanced 7-day WEEKLY study & assignment execution plan in Markdown prioritizing urgent deadlines, upcoming exams, and daily study capacity.",
    };

    const markdown = await generateAiText({
      systemPrompt:
        "You are an expert university tutor creating clear, accurate, Markdown-formatted study material grounded strictly in the provided text.",
      userPrompt: `${modeInstructions[mode]}

Source Title: ${title ?? "Study Material"}
Source Content:
${trimmedSource}`,
    });

    return NextResponse.json({ markdown });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI generation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
