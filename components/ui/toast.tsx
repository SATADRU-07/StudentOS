"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useWorkspace } from "@/context/workspace-context";
import { cn } from "@/lib/utils";
import type { ToastVariant } from "@/types";

const VARIANT_CONFIG: Record<
  ToastVariant,
  { icon: typeof CheckCircle2; accent: string; border: string }
> = {
  success: {
    icon: CheckCircle2,
    accent: "text-[var(--sos-status-success)]",
    border: "border-[rgba(54,201,143,0.3)]",
  },
  info: {
    icon: Info,
    accent: "text-[var(--sos-accent-cyan)]",
    border: "border-[rgba(85,200,232,0.3)]",
  },
  warning: {
    icon: AlertTriangle,
    accent: "text-[var(--sos-status-warning)]",
    border: "border-[rgba(245,184,92,0.3)]",
  },
  danger: {
    icon: AlertCircle,
    accent: "text-[var(--sos-status-danger)]",
    border: "border-[rgba(241,111,121,0.3)]",
  },
};

export function ToastViewport() {
  const { toasts, dismissToast } = useWorkspace();
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const cfg = VARIANT_CONFIG[toast.variant];
          const Icon = cfg.icon;
          return (
            <motion.div
              key={toast.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-[var(--sos-radius-md)] border bg-[var(--sos-bg-elevated)]/95 p-3.5 shadow-[var(--sos-shadow-elevated)] backdrop-blur-md",
                cfg.border
              )}
            >
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", cfg.accent)} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--sos-text-primary)]">
                  {toast.title}
                </p>
                {toast.description ? (
                  <p className="mt-0.5 truncate text-xs text-[var(--sos-text-secondary)]">
                    {toast.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
