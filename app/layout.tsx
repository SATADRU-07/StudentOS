import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { WorkspaceProvider } from "@/context/workspace-context";
import { siteConfig } from "@/configuration/site";
import { loadServerWorkspaceBootstrap } from "@/services/server-session.service";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  icons: {
    icon: "/studentos-mark.svg",
  },
};

async function WorkspaceBootstrap({ children }: { children: ReactNode }) {
  const bootstrap = await loadServerWorkspaceBootstrap();
  return <WorkspaceProvider bootstrap={bootstrap}>{children}</WorkspaceProvider>;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--sos-bg-primary)] text-[var(--sos-text-primary)]">
        <Suspense fallback={<div className="min-h-screen bg-[var(--sos-bg-primary)]" />}>
          <WorkspaceBootstrap>{children}</WorkspaceBootstrap>
        </Suspense>
      </body>
    </html>
  );
}
