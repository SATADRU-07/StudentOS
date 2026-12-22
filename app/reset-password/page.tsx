"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { resetPasswordSchema } from "@/lib/validations/studentos";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { isConfigured } = getSupabaseConfig();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isConfigured) {
      setError("Supabase credentials are missing in .env.local.");
      return;
    }

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid password.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setLoading(true);
    const { error: updateErr } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });
    setLoading(false);

    if (updateErr) {
      setError(updateErr.message);
      return;
    }

    router.push("/");
    router.refresh();
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password for your StudentOS account."
      footer={
        <Link href="/login" className="text-[var(--sos-accent-cyan)] hover:underline">
          Return to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3.5 py-2.5 text-xs text-[#F79AA1]">
            {error}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="reset-pass" className="text-xs font-medium text-[var(--sos-text-secondary)]">
            New password
          </label>
          <div className="relative">
            <Lock className="absolute top-3 left-3 h-4 w-4 text-[var(--sos-text-muted)]" aria-hidden="true" />
            <input
              id="reset-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-[var(--sos-radius-md)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] py-2.5 pr-3 pl-9 text-sm text-[var(--sos-text-primary)] focus:border-[var(--sos-accent-purple)] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reset-confirm" className="text-xs font-medium text-[var(--sos-text-secondary)]">
            Confirm new password
          </label>
          <div className="relative">
            <Lock className="absolute top-3 left-3 h-4 w-4 text-[var(--sos-text-muted)]" aria-hidden="true" />
            <input
              id="reset-confirm"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="w-full rounded-[var(--sos-radius-md)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] py-2.5 pr-3 pl-9 text-sm text-[var(--sos-text-primary)] focus:border-[var(--sos-accent-purple)] focus:outline-none"
            />
          </div>
        </div>

        <Button type="submit" variant="primary" className="w-full" disabled={loading || !isConfigured}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Updating password...
            </>
          ) : (
            "Update password"
          )}
        </Button>
      </form>
    </AuthShell>
  );
}
