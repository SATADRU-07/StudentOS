"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { forgotPasswordSchema } from "@/lib/validations/studentos";

export default function ForgotPasswordPage() {
  const { isConfigured } = getSupabaseConfig();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isConfigured) {
      setError("Supabase credentials are missing in .env.local.");
      return;
    }

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setLoading(true);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);

    if (resetErr) {
      setError(resetErr.message);
      return;
    }

    setSent(true);
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We will send a secure recovery link to your email address."
      footer={
        <Link href="/login" className="text-[var(--sos-accent-cyan)] hover:underline">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-3 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-[var(--sos-status-success)]" aria-hidden="true" />
          <p className="text-sm font-medium text-[var(--sos-text-primary)]">
            Recovery email sent
          </p>
          <p className="text-xs text-[var(--sos-text-secondary)]">
            Check your inbox at <span className="font-mono text-[var(--sos-text-primary)]">{email}</span> and follow the link to set a new password.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3.5 py-2.5 text-xs text-[#F79AA1]">
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Account email
            </label>
            <div className="relative">
              <Mail className="absolute top-3 left-3 h-4 w-4 text-[var(--sos-text-muted)]" aria-hidden="true" />
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full rounded-[var(--sos-radius-md)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] py-2.5 pr-3 pl-9 text-sm text-[var(--sos-text-primary)] focus:border-[var(--sos-accent-purple)] focus:outline-none"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" className="w-full" disabled={loading || !isConfigured}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Sending link...
              </>
            ) : (
              "Send reset link"
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
