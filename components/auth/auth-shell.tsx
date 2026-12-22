"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { AmbientBackdrop } from "@/components/layout/ambient-backdrop";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Card } from "@/components/ui/card";
import { getSupabaseConfig } from "@/lib/supabase/env";

export interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  const { isConfigured } = getSupabaseConfig();

  return (
    <div className="sos-surface-texture relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="sos-grain-overlay fixed inset-0 z-0" aria-hidden="true" />
      <AmbientBackdrop />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="mb-5">
            <BrandLogo showTagline />
          </Link>
          <h1 className="sos-gradient-text text-2xl font-bold tracking-tight sm:text-[28px]">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--sos-text-secondary)]">
            {subtitle}
          </p>
        </div>

        {!isConfigured ? (
          <div className="rounded-[var(--sos-radius-md)] border border-[rgba(245,184,92,0.35)] bg-[var(--sos-status-warning-muted)] p-4 text-xs leading-relaxed text-[#FCE0AE]">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sos-status-warning)]" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold text-[var(--sos-text-primary)]">
                  Supabase credentials not configured yet
                </p>
                <p>
                  Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
                  <code className="font-mono">.env.local</code> to enable real authentication. Authentication is disabled until configured.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        <Card elevated className="p-6 sm:p-7">
          {children}
        </Card>

        {footer ? (
          <div className="text-center text-xs text-[var(--sos-text-secondary)]">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
