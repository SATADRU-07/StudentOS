import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isMissingTableError } from "@/lib/supabase/errors";
import { onboardingSchema } from "@/lib/validations/studentos";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase credentials are not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawBody: unknown = await request.json().catch(() => null);
  const parsed = onboardingSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid onboarding payload." },
      { status: 400 }
    );
  }

  const payload = parsed.data;

  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ??
    (user.user_metadata?.picture as string | undefined) ??
    null;

  const { error: profileErr } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      email: user.email ?? "",
      full_name: payload.fullName,
      avatar_url: avatarUrl,
      onboarding_completed: true,
    },
    { onConflict: "id" }
  );

  const warnings: string[] = [];
  if (profileErr) {
    if (!isMissingTableError(profileErr)) {
      return NextResponse.json({ error: profileErr.message }, { status: 500 });
    }
    warnings.push(`profiles: ${profileErr.message}`);
  }

  const { error: academicErr } = await supabase
    .from("academic_profiles")
    .upsert(
      {
        user_id: user.id,
        college: payload.college || null,
        degree: payload.degree || null,
        department: payload.department || null,
        academic_year: payload.academicYear || null,
        current_semester_name: payload.semesterName || null,
        attendance_target: payload.attendanceTarget,
      },
      { onConflict: "user_id" }
    );

  // Do not block onboarding completion if optional secondary tables have not been migrated yet
  if (academicErr) warnings.push(`academic_profiles: ${academicErr.message}`);

  const { error: settingsErr } = await supabase.from("user_settings").upsert(
    {
      user_id: user.id,
      attendance_target: payload.attendanceTarget,
    },
    { onConflict: "user_id" }
  );
  if (settingsErr) warnings.push(`user_settings: ${settingsErr.message}`);

  let semesterId: string | null = null;
  if (payload.semesterName) {
    const { data: semRow, error: semErr } = await supabase
      .from("semesters")
      .insert({
        user_id: user.id,
        name: payload.semesterName,
        is_active: true,
      })
      .select("id")
      .single();
    if (semErr) warnings.push(`semesters: ${semErr.message}`);
    semesterId = semRow?.id ?? null;
  }

  if (payload.subjects.length > 0) {
    const subjectRows = payload.subjects.map((sub, idx) => ({
      user_id: user.id,
      semester_id: semesterId,
      code: sub.code,
      name: sub.name,
      credits: sub.credits,
      faculty: sub.faculty || null,
      room: sub.room || null,
      accent: (idx % 2 === 0 ? "purple" : "cyan") as "purple" | "cyan",
    }));

    const { error: subErr } = await supabase.from("subjects").insert(subjectRows);
    if (subErr) {
      warnings.push(`subjects: ${subErr.message}`);
    }
  }

  return NextResponse.json({ ok: true, warnings });
}
