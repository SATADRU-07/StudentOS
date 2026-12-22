import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isMissingTableError } from "@/lib/supabase/errors";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "image/png",
  "image/jpeg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const createDocSchema = z.object({
  name: z.string().trim().min(1).max(160),
  folderLabel: z.enum(["Syllabi", "Lab Manuals", "Notes PDF", "Certificates"]),
  subjectLabel: z.string().trim().min(1).max(80).default("General"),
  storagePath: z.string().trim().min(3),
  mimeType: z.string().refine((m) => ALLOWED_MIME_TYPES.has(m), "Unsupported file type."),
  sizeBytes: z.number().int().min(1).max(10485760),
});

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw: unknown = await request.json().catch(() => null);
  const parsed = createDocSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid document metadata." },
      { status: 400 }
    );
  }

  // Enforce strict user folder ownership
  if (!parsed.data.storagePath.startsWith(`${user.id}/`)) {
    return NextResponse.json({ error: "Invalid storage path." }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("documents")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      folder_label: parsed.data.folderLabel,
      subject_label: parsed.data.subjectLabel,
      storage_path: parsed.data.storagePath,
      mime_type: parsed.data.mimeType,
      size_bytes: parsed.data.sizeBytes,
    })
    .select("*")
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      return NextResponse.json({ document: null, localFallback: true });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ document: data });
}
