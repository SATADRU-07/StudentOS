"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  GraduationCap,
  X,
} from "lucide-react";
import { NAV_GROUPS, NAV_ITEMS } from "@/components/layout/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";
import { useWorkspace } from "@/context/workspace-context";
import { DEFAULT_WORKSPACES } from "@/lib/constants";
import { cn } from "@/lib/utils";

function SidebarContent({
  collapsed,
  onNavigate,
  isMobile = false,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  isMobile?: boolean;
}) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const {
    profile,
    activeWorkspaceId,
    setActiveWorkspaceId,
    toggleSidebar,
    notifications,
    showToast,
  } = useWorkspace();

  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeWorkspace =
    DEFAULT_WORKSPACES.find((w) => w.id === activeWorkspaceId) ?? DEFAULT_WORKSPACES[0];

  return (
    <div
      className={cn(
        "relative flex h-full flex-col text-[var(--sos-text-primary)]",
        "bg-[linear-gradient(180deg,rgba(14,19,38,0.82)_0%,rgba(8,11,22,0.86)_55%,rgba(10,14,28,0.9)_100%)]",
        "backdrop-blur-2xl",
        "shadow-[inset_-1px_0_0_rgba(255,255,255,0.06),inset_1px_0_0_rgba(255,255,255,0.04)]"
      )}
    >
      {/* Subtle top-edge ambient violet aura inside the glass rail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 left-1/2 h-40 w-48 -translate-x-1/2 rounded-full bg-[rgba(146,117,255,0.16)] blur-[55px]"
      />
      {/* Luminous vertical seam echoing the WebGL Aurora ribbons */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 bottom-0 w-px bg-gradient-to-b from-[rgba(146,117,255,0.42)] via-[rgba(85,214,232,0.18)] to-[rgba(146,117,255,0.28)]"
      />

      {/* Brand + Collapse Header */}
      <div
        className={cn(
          "relative z-10 flex h-[var(--sos-header-height)] shrink-0 items-center border-b border-white/[0.08] px-3.5",
          "after:pointer-events-none after:absolute after:inset-x-4 after:bottom-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-[rgba(146,117,255,0.3)] after:to-transparent",
          collapsed ? "justify-center px-2" : "justify-between"
        )}
      >
        {!collapsed ? (
          <Link href="/home" onClick={onNavigate} className="rounded-md focus-visible:outline-2">
            <BrandLogo size="sm" />
          </Link>
        ) : (
          <Link
            href="/home"
            onClick={onNavigate}
            aria-label="StudentOS Home"
            title="StudentOS"
            className="group relative flex h-10 w-10 items-center justify-center rounded-xl border border-[rgba(146,117,255,0.4)] bg-[linear-gradient(145deg,rgba(146,117,255,0.28)_0%,rgba(17,24,42,0.9)_65%,rgba(85,214,232,0.18)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_20px_-6px_rgba(146,117,255,0.55)] transition-all duration-150 hover:scale-105 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_10px_24px_-4px_rgba(146,117,255,0.72)] active:scale-95"
          >
            <GraduationCap className="h-4.5 w-4.5 text-[#EFEAFF] drop-shadow-[0_0_8px_rgba(146,117,255,0.8)]" aria-hidden="true" />
          </Link>
        )}

        {!isMobile ? (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[var(--sos-text-secondary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-150 hover:border-[rgba(146,117,255,0.38)] hover:bg-[rgba(146,117,255,0.14)] hover:text-[var(--sos-text-primary)] active:scale-95 cursor-pointer",
              collapsed && "hidden"
            )}
          >
            <ChevronsLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-[var(--sos-text-secondary)] hover:text-[var(--sos-text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && !isMobile ? (
        <div className="relative z-10 flex justify-center border-b border-white/[0.07] py-2.5">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="group relative flex h-8 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[linear-gradient(180deg,rgba(24,33,58,0.8)_0%,rgba(12,17,32,0.86)_100%)] text-[var(--sos-text-secondary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_4px_12px_-4px_rgba(0,0,0,0.7)] transition-all duration-150 hover:border-[rgba(146,117,255,0.44)] hover:text-[var(--sos-text-primary)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_16px_-4px_rgba(146,117,255,0.45)] active:scale-95 cursor-pointer"
          >
            <ChevronsRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Dimensional Workspace Switcher */}
      {!collapsed ? (
        <div className="relative z-20 px-3 pt-3 pb-2">
          <button
            type="button"
            onClick={() => setWorkspaceOpen((o) => !o)}
            aria-expanded={workspaceOpen}
            className="group flex w-full items-center justify-between gap-2 rounded-xl border border-white/[0.1] bg-[linear-gradient(145deg,rgba(24,33,58,0.78)_0%,rgba(12,17,32,0.84)_100%)] px-2.5 py-2 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_8px_20px_-8px_rgba(0,0,0,0.8)] transition-all duration-150 hover:border-[rgba(146,117,255,0.4)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_24px_-8px_rgba(146,117,255,0.34)] active:scale-[0.99] cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[rgba(146,117,255,0.4)] bg-[linear-gradient(145deg,rgba(146,117,255,0.28)_0%,rgba(85,214,232,0.14)_100%)] text-[#DCD5FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_12px_-4px_rgba(146,117,255,0.5)]">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold tracking-tight text-[var(--sos-text-primary)]">
                  {activeWorkspace.name}
                </p>
                <p className="truncate text-[11px] text-[var(--sos-text-muted)]">
                  {activeWorkspace.subtitle}
                </p>
              </div>
            </div>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-[var(--sos-text-secondary)] transition-transform duration-200",
                workspaceOpen && "rotate-180 text-[var(--sos-accent-cyan)]"
              )}
              aria-hidden="true"
            />
          </button>

          <AnimatePresence>
            {workspaceOpen ? (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-3 left-3 z-30 mt-1.5 rounded-xl border border-white/[0.14] bg-[rgba(14,19,36,0.95)] p-1.5 shadow-[0_18px_40px_-8px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl"
              >
                {DEFAULT_WORKSPACES.map((ws) => {
                  const selected = ws.id === activeWorkspace.id;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => {
                        setActiveWorkspaceId(ws.id);
                        setWorkspaceOpen(false);
                        showToast("Workspace switched", ws.name, "info");
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-all cursor-pointer",
                        selected
                          ? "bg-[rgba(146,117,255,0.14)] text-[var(--sos-text-primary)]"
                          : "text-[var(--sos-text-secondary)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)]"
                      )}
                    >
                      <div>
                        <p className="font-medium">{ws.name}</p>
                        <p className="text-[11px] text-[var(--sos-text-muted)]">{ws.semesterTag}</p>
                      </div>
                      {selected ? (
                        <Check className="h-3.5 w-3.5 text-[var(--sos-accent-cyan)]" aria-hidden="true" />
                      ) : null}
                    </button>
                  );
                })}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      ) : null}

      {/* Scrollable Navigation Groups */}
      <nav
        aria-label="Primary navigation"
        className={cn(
          "sos-scroll relative z-10 flex-1 overflow-y-auto",
          collapsed ? "space-y-3 overflow-x-visible px-2 py-3" : "space-y-4 px-3 py-3"
        )}
      >
        {NAV_GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group} className={collapsed ? "space-y-2" : "space-y-1"}>
              {!collapsed ? (
                <div className="flex items-center gap-2 px-2 pb-1">
                  <p className="shrink-0 text-[10px] font-semibold tracking-[0.12em] text-[var(--sos-text-muted)] uppercase">
                    {group}
                  </p>
                  <div className="h-px flex-1 bg-gradient-to-r from-white/[0.1] to-transparent" />
                </div>
              ) : (
                <div className="mx-auto my-1 h-px w-7 bg-gradient-to-r from-transparent via-white/[0.16] to-transparent" />
              )}

              <ul className={collapsed ? "flex flex-col items-center gap-2" : "space-y-1"}>
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  const showNotifBadge =
                    item.badgeKey === "notifications" && unreadCount > 0;

                  if (collapsed) {
                    return (
                      <li key={item.id} className="relative">
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          aria-label={item.label}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "group relative flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-150 active:scale-95",
                            "border backdrop-blur-md",
                            active
                              ? "border-[rgba(146,117,255,0.6)] bg-[linear-gradient(145deg,rgba(146,117,255,0.34)_0%,rgba(101,139,255,0.18)_58%,rgba(85,214,232,0.16)_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_8px_22px_-4px_rgba(146,117,255,0.62),0_0_14px_-4px_rgba(85,214,232,0.35)]"
                              : "border-white/[0.09] bg-[linear-gradient(160deg,rgba(24,33,58,0.72)_0%,rgba(11,16,30,0.82)_100%)] text-[var(--sos-text-secondary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_6px_14px_-6px_rgba(0,0,0,0.85)] hover:-translate-y-[1.5px] hover:border-[rgba(146,117,255,0.44)] hover:bg-[linear-gradient(145deg,rgba(146,117,255,0.2)_0%,rgba(17,24,44,0.9)_100%)] hover:text-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_20px_-6px_rgba(146,117,255,0.45)]"
                          )}
                        >
                          {active ? (
                            <motion.span
                              layoutId="sidebar-collapsed-active-dot"
                              aria-hidden="true"
                              className="absolute top-2 bottom-2 -left-[9px] w-[3px] rounded-r-full bg-gradient-to-b from-[#b29dff] via-[#658bff] to-[#55d6e8] shadow-[0_0_12px_rgba(146,117,255,0.95)]"
                            />
                          ) : null}

                          <Icon
                            className={cn(
                              "h-[18px] w-[18px] transition-transform duration-150 group-hover:scale-110",
                              active
                                ? "text-[#EFF6FF] drop-shadow-[0_0_8px_rgba(85,214,232,0.75)]"
                                : "text-[var(--sos-text-secondary)] group-hover:text-[var(--sos-accent-cyan)]"
                            )}
                            strokeWidth={active ? 2.15 : 1.8}
                            aria-hidden="true"
                          />

                          {showNotifBadge ? (
                            <span
                              aria-label={`${unreadCount} unread notifications`}
                              className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#55D6E8] shadow-[0_0_8px_#55D6E8]"
                            />
                          ) : null}

                          {/* Floating Glass Tooltip */}
                          <span
                            role="tooltip"
                            className="pointer-events-none fixed left-[84px] z-50 -translate-x-1 whitespace-nowrap rounded-lg border border-white/[0.14] bg-[rgba(12,17,34,0.96)] px-2.5 py-1.5 text-xs font-medium text-[var(--sos-text-primary)] opacity-0 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.9),0_0_18px_-8px_rgba(146,117,255,0.5)] backdrop-blur-xl transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                          >
                            {item.label}
                            {showNotifBadge ? (
                              <span className="ml-1.5 rounded-full bg-[var(--sos-accent-purple)] px-1.5 py-0.2 font-mono text-[10px] font-semibold text-[#060812]">
                                {unreadCount}
                              </span>
                            ) : null}
                          </span>
                        </Link>
                      </li>
                    );
                  }

                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium tracking-[-0.01em] transition-all duration-150 active:scale-[0.985]",
                          "border",
                          active
                            ? "border-[rgba(146,117,255,0.48)] bg-[linear-gradient(95deg,rgba(146,117,255,0.28)_0%,rgba(101,139,255,0.14)_58%,rgba(85,214,232,0.08)_100%)] text-[var(--sos-text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_24px_-8px_rgba(146,117,255,0.52)]"
                            : "border-transparent text-[var(--sos-text-secondary)] hover:border-white/[0.09] hover:bg-[linear-gradient(95deg,rgba(255,255,255,0.06)_0%,rgba(146,117,255,0.05)_100%)] hover:text-[var(--sos-text-primary)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        )}
                      >
                        {active ? (
                          <motion.span
                            layoutId="sidebar-expanded-active-edge"
                            aria-hidden="true"
                            className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-[#b29dff] via-[#658bff] to-[#55d6e8] shadow-[0_0_14px_rgba(146,117,255,0.95)]"
                          />
                        ) : null}

                        {/* Dimensional Icon Well */}
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all duration-150",
                            active
                              ? "border-[rgba(85,214,232,0.4)] bg-[linear-gradient(145deg,rgba(146,117,255,0.3)_0%,rgba(85,214,232,0.18)_100%)] text-[#EFF6FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_0_12px_-3px_rgba(85,214,232,0.5)]"
                              : "border-white/[0.06] bg-white/[0.03] text-[var(--sos-text-muted)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] group-hover:scale-105 group-hover:border-[rgba(146,117,255,0.3)] group-hover:bg-[rgba(146,117,255,0.12)] group-hover:text-[var(--sos-accent-cyan)]"
                          )}
                        >
                          <Icon className="h-[15px] w-[15px]" strokeWidth={active ? 2.15 : 1.8} aria-hidden="true" />
                        </span>

                        <span className="flex-1 truncate">{item.label}</span>

                        {showNotifBadge ? (
                          <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-gradient-to-r from-[#9275FF] to-[#55D6E8] px-1.5 text-[10px] font-bold text-[#060812] shadow-[0_0_10px_rgba(146,117,255,0.6)]">
                            {unreadCount}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Dimensional Bottom Profile Card */}
      <div className="relative z-10 shrink-0 border-t border-white/[0.08] p-3">
        <Link
          href="/settings"
          onClick={onNavigate}
          title={collapsed ? `${profile.name} — ${profile.program}` : undefined}
          className={cn(
            "group flex items-center gap-2.5 rounded-xl border border-white/[0.09] bg-[linear-gradient(145deg,rgba(22,30,54,0.72)_0%,rgba(10,14,26,0.82)_100%)] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_18px_-8px_rgba(0,0,0,0.85)] transition-all duration-150 hover:border-[rgba(146,117,255,0.4)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_10px_22px_-8px_rgba(146,117,255,0.35)] active:scale-[0.985]",
            collapsed && "justify-center p-1.5"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[rgba(146,117,255,0.45)] bg-[linear-gradient(145deg,rgba(146,117,255,0.42)_0%,rgba(85,214,232,0.28)_100%)] text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_0_14px_-4px_rgba(146,117,255,0.6)]">
            {profile.initials}
          </div>
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--sos-text-primary)]">
                {profile.name}
              </p>
              <p className="truncate text-[11px] text-[var(--sos-text-muted)]">
                {profile.program}
              </p>
            </div>
          ) : null}
        </Link>
      </div>
    </div>
  );
}

export function AppSidebar() {
  const { sidebarCollapsed, mobileNavOpen, setMobileNavOpen } = useWorkspace();
  const prefersReducedMotion = useReducedMotion();

  return (
    <>
      {/* Desktop Collapsible 3D Glass Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 76 : 264 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-20 hidden h-screen shrink-0 shadow-[12px_0_36px_-16px_rgba(0,0,0,0.85)] lg:block"
      >
        <SidebarContent collapsed={sidebarCollapsed} />
      </motion.aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileNavOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            />
            <motion.div
              initial={prefersReducedMotion ? false : { x: "-100%" }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: "-100%" }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 h-full w-72 max-w-[82vw] border-r border-white/[0.12] bg-[var(--sos-bg-sidebar)] shadow-[var(--sos-shadow-elevated)]"
            >
              <SidebarContent
                collapsed={false}
                isMobile
                onNavigate={() => setMobileNavOpen(false)}
              />
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
