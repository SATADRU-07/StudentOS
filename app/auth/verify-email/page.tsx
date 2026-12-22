"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/env";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const { isConfigured } = getSupabaseConfig();

  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleResend = async () => {
    if (!isConfigured || !email) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setLoading(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
    setLoading(false);

    setStatus(error ? error.message : "Verification email re-sent. Check your inbox.");
  };

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Confirm your email address to activate your StudentOS account."
      footer={
        <Link href="/login" className="text-[var(--sos-accent-cyan)] hover:underline">
          Back to sign in
        </Link>
      }
    >
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[rgba(85,200,232,0.3)] bg-[var(--sos-accent-cyan-muted)] text-[var(--sos-accent-cyan)]">
          <MailCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-sm text-[var(--sos-text-secondary)]">
          We sent a verification link{email ? ` to ` : "."}
          {email ? <span className="font-mono text-[var(--sos-text-primary)]">{email}</span> : null}
        </p>

        {status ? (
          <p className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-xs text-[var(--sos-text-secondary)]">
            {status}
          </p>
        ) : null}

        {email ? (
          <Button
            variant="secondary"
            className="w-full"
            disabled={loading || !isConfigured}
            onClick={handleResend}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Resend verification email"
            )}
          </Button>
        ) : null}
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--sos-bg-primary)]" />}>
      <VerifyEmailInner />
    </Suspense>
  );
}
