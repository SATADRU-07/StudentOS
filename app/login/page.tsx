"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { loginSchema } from "@/lib/validations/studentos";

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

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isConfigured, googleEnabled } = getSupabaseConfig();

  const urlError = searchParams.get("error");
  const urlErrorDesc = searchParams.get("error_description");
  const initialError =
    urlErrorDesc ||
    (urlError === "supabase_not_configured"
      ? "Supabase credentials are missing in .env.local. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
      : urlError === "auth_callback_failed"
      ? "Authentication callback failed or expired. Please try signing in again."
      : urlError
      ? `Sign-in error: ${urlError}`
      : null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);

  const nextParam = searchParams.get("next");
  const safeNext =
    nextParam && nextParam !== "/" && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/home";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isConfigured) {
      setError("Supabase credentials are missing in .env.local. Login cannot proceed.");
      return;
    }

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid login details.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setLoading(true);
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setLoading(false);

    if (signInErr) {
      setError(signInErr.message);
      return;
    }

    router.push(safeNext);
    router.refresh();
  };

  const handleGoogleSignIn = async () => {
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
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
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
      title="Sign in to StudentOS"
      subtitle="Sign in with Google or email to access your college workspace."
      footer={
        <p>
          New to StudentOS?{" "}
          <Link href="/signup" className="font-medium text-[var(--sos-accent-purple)] hover:underline">
            Create an account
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
            <code className="font-mono">.env.local</code> to enable authentication.
          </div>
        ) : null}

        {googleEnabled ? (
          <>
            <Button
              type="button"
              variant="secondary"
              className="h-10 w-full bg-[var(--sos-bg-elevated)] font-medium text-[var(--sos-text-primary)]"
              disabled={loading}
              onClick={handleGoogleSignIn}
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
            <label htmlFor="login-email" className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute top-3 left-3 h-4 w-4 text-[var(--sos-text-muted)]" aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-[var(--sos-accent-cyan)] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute top-3 left-3 h-4 w-4 text-[var(--sos-text-muted)]" aria-hidden="true" />
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={INPUT_CLASS}
              />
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
                Signing in...
              </>
            ) : (
              <>
                Sign in with email
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--sos-bg-primary)]" />}>
      <LoginForm />
    </Suspense>
  );
}
