import { NextResponse } from "next/server";
import { saveLocalFile } from "@/lib/storage/local-files";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    const saved = await saveLocalFile(file);
    return NextResponse.json({ file: saved }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save uploaded file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
