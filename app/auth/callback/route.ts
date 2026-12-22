import { NextResponse } from "next/server";
import { isMissingTableError } from "@/lib/supabase/errors";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function sanitizeNextPath(nextParam: string | null): string {
  if (!nextParam || nextParam === "/") return "/home";
  if (!nextParam.startsWith("/") || nextParam.startsWith("//")) {
    return "/home";
  }
  return nextParam;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");
  const oauthErrorDescription = searchParams.get("error_description");
  const nextPath = sanitizeNextPath(searchParams.get("next"));

  if (oauthError) {
    const params = new URLSearchParams({ error: oauthError });
    if (oauthErrorDescription) {
      params.set("error_description", oauthErrorDescription);
    }
    return NextResponse.redirect(`${origin}/login?${params.toString()}`);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?error=supabase_not_configured`);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (nextPath === "/reset-password") {
        return NextResponse.redirect(`${origin}/reset-password`);
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile, error: profileErr } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", user.id)
          .maybeSingle();

        if (!isMissingTableError(profileErr) && (!profile || !profile.onboarding_completed)) {
          return NextResponse.redirect(`${origin}/onboarding`);
        }
      }

      return NextResponse.redirect(`${origin}${nextPath}`);
    }

    const params = new URLSearchParams({
      error: "auth_callback_failed",
      error_description: error.message,
    });
    return NextResponse.redirect(`${origin}/login?${params.toString()}`);
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
