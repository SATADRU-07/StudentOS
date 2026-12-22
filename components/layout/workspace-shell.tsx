import type { ReactNode } from "react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/configuration/site";

export interface WorkspaceShellProps {
  children: ReactNode;
}

export function WorkspaceShell({ children }: WorkspaceShellProps) {
  return (
    <div className="sos-surface-texture relative flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-[var(--sos-border)] bg-[rgba(13,17,25,0.82)] backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[var(--sos-container-max)] items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo showTagline />

          <div className="flex items-center gap-2.5">
            <Badge variant="purple">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[var(--sos-accent-purple)]"
              />
              {siteConfig.phase}
            </Badge>
            <span className="hidden font-mono text-xs text-[var(--sos-text-muted)] sm:inline">
              v{siteConfig.version}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[var(--sos-container-max)] flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60">
        <div className="mx-auto flex w-full max-w-[var(--sos-container-max)] flex-col gap-2 px-4 py-5 text-xs text-[var(--sos-text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            <span className="font-medium text-[var(--sos-text-secondary)]">
              {siteConfig.name}
            </span>{" "}
            — {siteConfig.tagline}
          </p>
          <p className="font-mono">Local workspace foundation</p>
        </div>
      </footer>
    </div>
  );
}
