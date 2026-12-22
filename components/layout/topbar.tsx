"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronRight,
  Home,
  LogIn,
  LogOut,
  Menu,
  Settings,
  Timer,
  BarChart3,
} from "lucide-react";
import { GlobalSearch } from "@/components/layout/global-search";
import { getNavItemByPath } from "@/components/layout/navigation";
import { QuickAddMenu } from "@/components/layout/quick-add-menu";
import { useWorkspace } from "@/context/workspace-context";
import { cn } from "@/lib/utils";

export function Topbar() {
  const pathname = usePathname();
  const currentNav = getNavItemByPath(pathname);
  const {
    authMode,
    isAuthenticated,
    signOut,
    profile,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    setMobileNavOpen,
  } = useWorkspace();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifOpen && !notifRef.current?.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileOpen && !profileRef.current?.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [notifOpen, profileOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--sos-border)] bg-[rgba(7,10,20,0.62)] backdrop-blur-xl after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-[rgba(146,117,255,0.34)] after:to-transparent">
      <div className="mx-auto flex h-[var(--sos-header-height)] w-full max-w-[var(--sos-container-max)] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile drawer trigger + Breadcrumbs */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation drawer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-card)] text-[var(--sos-text-secondary)] hover:text-[var(--sos-text-primary)] lg:hidden cursor-pointer"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs sm:flex">
            <Link
              href="/home"
              title="Home Overview"
              className="inline-flex items-center gap-1 rounded-md border border-transparent px-1.5 py-1 text-[var(--sos-text-muted)] transition-all hover:border-white/[0.08] hover:bg-white/[0.05] hover:text-[var(--sos-text-primary)]"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Home</span>
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[var(--sos-text-muted)]" aria-hidden="true" />
            {currentNav.href !== "/" ? (
              <>
                <span className="hidden text-[var(--sos-text-muted)] md:inline">
                  {currentNav.group}
                </span>
                <ChevronRight className="hidden h-3.5 w-3.5 text-[var(--sos-text-muted)] md:inline" aria-hidden="true" />
              </>
            ) : null}
            <span className="truncate font-medium text-[var(--sos-text-primary)]">
              {currentNav.label}
            </span>
          </nav>
        </div>

        {/* Right: Search, Quick Add, Notifications, Profile */}
        <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
          <GlobalSearch />

          <div className="hidden sm:block">
            <QuickAddMenu />
          </div>
          <div className="sm:hidden">
            <QuickAddMenu compact />
          </div>

          {/* Notifications Popover */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setProfileOpen(false);
              }}
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              className="relative flex h-9 w-9 items-center justify-center rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-card)] text-[var(--sos-text-secondary)] transition-colors hover:border-[var(--sos-border-strong)] hover:text-[var(--sos-text-primary)] cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--sos-status-danger)] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              ) : null}
            </button>

            {notifOpen ? (
              <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-[var(--sos-radius-md)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-elevated)] shadow-[var(--sos-shadow-elevated)]">
                <div className="flex items-center justify-between border-b border-[var(--sos-border)] px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-[var(--sos-text-primary)]">
                    Notifications
                  </span>
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-medium text-[var(--sos-accent-purple)] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  ) : null}
                </div>
                <ul className="max-h-72 divide-y divide-[var(--sos-border)] overflow-y-auto">
                  {notifications.slice(0, 4).map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
                      >
                        <span
                          className={cn(
                            "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                            n.read ? "bg-transparent" : "bg-[var(--sos-accent-purple)]"
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-[var(--sos-text-primary)]">
                            {n.title}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--sos-text-secondary)]">
                            {n.message}
                          </p>
                          <p className="mt-1 text-[10px] text-[var(--sos-text-muted)]">
                            {n.timestamp}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-[var(--sos-border)] px-3.5 py-2 text-center">
                  <Link
                    href="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-medium text-[var(--sos-accent-cyan)] hover:underline"
                  >
                    View all notifications →
                  </Link>
                </div>
              </div>
            ) : null}
          </div>

          {/* Profile Dropdown */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((o) => !o);
                setNotifOpen(false);
              }}
              aria-label="Open profile menu"
              aria-expanded={profileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(139,124,255,0.4)] bg-gradient-to-br from-[#8B7CFF]/35 to-[#55C8E8]/25 text-xs font-semibold text-[var(--sos-text-primary)] transition-transform hover:scale-[1.03] cursor-pointer"
            >
              {profile.initials}
            </button>

            {profileOpen ? (
              <div className="absolute right-0 z-40 mt-2 w-56 rounded-[var(--sos-radius-md)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-elevated)] p-1.5 shadow-[var(--sos-shadow-elevated)]">
                <div className="border-b border-[var(--sos-border)] px-2.5 py-2">
                  <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
                    {profile.name}
                  </p>
                  <p className="truncate text-[11px] text-[var(--sos-text-muted)]">
                    {profile.email}
                  </p>
                </div>
                <div className="mt-1 space-y-0.5">
                  <Link
                    href="/performance"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-[var(--sos-radius-sm)] px-2.5 py-1.5 text-xs text-[var(--sos-text-secondary)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)]"
                  >
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Academic Performance
                  </Link>
                  <Link
                    href="/focus-mode"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-[var(--sos-radius-sm)] px-2.5 py-1.5 text-xs text-[var(--sos-text-secondary)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)]"
                  >
                    <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                    Focus Mode
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-[var(--sos-radius-sm)] px-2.5 py-1.5 text-xs text-[var(--sos-text-secondary)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)]"
                  >
                    <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                    Workspace Settings
                  </Link>
                  {isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        void signOut();
                      }}
                      className="flex w-full items-center gap-2 rounded-[var(--sos-radius-sm)] px-2.5 py-1.5 text-left text-xs text-[#F79AA1] hover:bg-white/[0.06] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      Sign out
                    </button>
                  ) : process.env.NEXT_PUBLIC_AUTH_DISABLED === "true" ? null : (
                    <Link
                      href="/login"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-[var(--sos-radius-sm)] px-2.5 py-1.5 text-xs text-[var(--sos-accent-cyan)] hover:bg-white/[0.06]"
                    >
                      <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                      {authMode === "unconfigured" ? "Auth Setup (/login)" : "Sign in"}
                    </Link>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
