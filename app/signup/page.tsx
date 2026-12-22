"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail, User } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { signUpSchema } from "@/lib/validations/studentos";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-md)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] py-2.5 pr-3 pl-9 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.7 7.3l3.2 2.3C7.7 7.6 9.7 6.2 12 6.2c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 8.3 2.5 5.2 4.6 3.7 7.3z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.5c2.5 0 4.6-.8 6.2-2.3l-2.9-2.4c-.8.6-1.9 1-3.3 1-3.8 0-5.1-2.5-5.4-3.8l-3.2 2.5c1.5 3 4.6 5 8.6 5z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.4-2.1 3.1l2.9 2.4c1.7-1.6 2.9-4.1 2.9-7.8z"
      />
    </svg>
  );
}

export default function SignUpPage() {
  const router = useRouter();
  const { isConfigured, googleEnabled } = getSupabaseConfig();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isConfigured) {
      setError("Supabase credentials are missing in .env.local. Sign up cannot proceed.");
      return;
    }

    const parsed = signUpSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your registration details.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setLoading(true);
    const { data, error: signUpErr } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
    setLoading(false);

    if (signUpErr) {
      setError(signUpErr.message);
      return;
    }

    if (data.session) {
      router.push("/onboarding");
      router.refresh();
    } else {
      router.push(`/auth/verify-email?email=${encodeURIComponent(parsed.data.email)}`);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    if (!isConfigured) {
      setError(
        "Supabase credentials are missing in .env.local. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then restart the dev server."
      );
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setLoading(true);
    const { data, error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        queryParams: {
          prompt: "select_account",
        },
      },
    });
    if (oauthErr) {
      setLoading(false);
      setError(oauthErr.message);
      return;
    }
    if (data?.url) {
      window.location.assign(data.url);
    }
  };

  return (
    <AuthShell
      title="Create your StudentOS account"
      subtitle="Continue with Google or email to start building your own academic workspace."
      footer={
        <p>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-[var(--sos-accent-purple)] hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <div className="space-y-4">
        {error ? (
          <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3.5 py-2.5 text-xs text-[#F79AA1]">
            {error}
          </div>
        ) : null}

        {!isConfigured && !error ? (
          <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(245,184,92,0.35)] bg-[var(--sos-status-warning-muted)] px-3.5 py-2.5 text-xs text-[#F5C97B]">
            Supabase is not configured yet. Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
            <code className="font-mono">.env.local</code> to enable sign up.
          </div>
        ) : null}

        {googleEnabled ? (
          <>
            <Button
              type="button"
              variant="secondary"
              className="h-10 w-full bg-[var(--sos-bg-elevated)] font-medium text-[var(--sos-text-primary)]"
              disabled={loading}
              onClick={handleGoogleSignUp}
            >
              <GoogleIcon />
              Continue with Google
            </Button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[var(--sos-border)]" />
              <span className="mx-3 shrink text-[11px] uppercase tracking-wider text-[var(--sos-text-muted)]">
                or with email
              </span>
              <div className="flex-grow border-t border-[var(--sos-border)]" />
            </div>
          </>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="signup-name" className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Full name
            </label>
            <div className="relative">
              <User className="absolute top-3 left-3 h-4 w-4 text-[var(--sos-text-muted)]" aria-hidden="true" />
              <input
                id="signup-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-email" className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute top-3 left-3 h-4 w-4 text-[var(--sos-text-muted)]" aria-hidden="true" />
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="signup-pass" className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute top-3 left-3 h-4 w-4 text-[var(--sos-text-muted)]" aria-hidden="true" />
                <input
                  id="signup-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="signup-confirm" className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Confirm password
              </label>
              <div className="relative">
                <Lock className="absolute top-3 left-3 h-4 w-4 text-[var(--sos-text-muted)]" aria-hidden="true" />
                <input
                  id="signup-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={loading || !isConfigured}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Creating account...
              </>
            ) : (
              <>
                Create account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}
