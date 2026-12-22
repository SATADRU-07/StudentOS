"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { AmbientBackdrop } from "@/components/layout/ambient-backdrop";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { CommandPalette } from "@/components/layout/command-palette";
import { QuickAddModal } from "@/components/layout/quick-add-menu";
import { Topbar } from "@/components/layout/topbar";
import { ToastViewport } from "@/components/ui/toast";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="sos-surface-texture relative flex min-h-screen w-full">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--sos-radius-sm)] focus:bg-[var(--sos-accent-purple)] focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-[#090B10]"
      >
        Skip to main content
      </a>
      <div className="sos-grain-overlay fixed inset-0 z-0" aria-hidden="true" />
      <AmbientBackdrop />

      <AppSidebar />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Topbar />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[var(--sos-container-max)] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8"
        >
          <motion.div
            key={pathname}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            {children}
          </motion.div>
        </main>
      </div>

      <CommandPalette />
      <QuickAddModal />
      <ToastViewport />
    </div>
  );
}
