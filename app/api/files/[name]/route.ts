import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { deleteLocalFile, inferMimeType, readLocalFile } from "@/lib/storage/local-files";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params;
  const decoded = decodeURIComponent(name);

  const local = await readLocalFile(decoded);
  if (local) {
    const download = request.nextUrl.searchParams.get("download") === "1";
    const disposition = download ? "attachment" : "inline";
    return new Response(new Uint8Array(local.buffer), {
      status: 200,
      headers: {
        "Content-Type": local.mimeType,
        "Content-Disposition": `${disposition}; filename="${local.filename.replace(/"/g, "")}"`,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // Fallback: allow serving an authenticated user's Supabase storage object when storagePath is passed
  const storagePath = request.nextUrl.searchParams.get("storagePath");
  if (storagePath) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user && storagePath.startsWith(`${user.id}/`)) {
        const { data, error } = await supabase.storage
          .from("student-documents")
          .download(storagePath);
        if (!error && data) {
          const buf = Buffer.from(await data.arrayBuffer());
          const filename = storagePath.split("/").pop() || decoded;
          return new Response(new Uint8Array(buf), {
            status: 200,
            headers: {
              "Content-Type": inferMimeType(filename, data.type),
              "Content-Disposition": `inline; filename="${filename.replace(/"/g, "")}"`,
              "Cache-Control": "private, max-age=3600",
              "X-Content-Type-Options": "nosniff",
            },
          });
        }
      }
    }
  }

  return NextResponse.json({ error: "File not found." }, { status: 404 });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params;
  const decoded = decodeURIComponent(name);
  const removed = await deleteLocalFile(decoded);
  return NextResponse.json({ ok: removed });
}
