"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="prose-invert max-w-none space-y-2.5 text-sm leading-relaxed text-[var(--sos-text-secondary)] [&_h1]:mt-4 [&_h1]:text-lg [&_h1]:font-semibold [&_h1]:text-[var(--sos-text-primary)] [&_h2]:mt-3.5 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-[var(--sos-text-primary)] [&_h3]:mt-3 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-[var(--sos-text-primary)] [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_strong]:font-semibold [&_strong]:text-[var(--sos-text-primary)] [&_code]:rounded [&_code]:bg-white/[0.08] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-[var(--sos-accent-cyan)] [&_pre]:overflow-x-auto [&_pre]:rounded-[var(--sos-radius-sm)] [&_pre]:border [&_pre]:border-[var(--sos-border)] [&_pre]:bg-[var(--sos-bg-primary)] [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_th]:border [&_th]:border-[var(--sos-border)] [&_th]:bg-[var(--sos-bg-secondary)] [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:text-[var(--sos-text-primary)] [&_td]:border [&_td]:border-[var(--sos-border)] [&_td]:px-2.5 [&_td]:py-1.5 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--sos-accent-purple)] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-[var(--sos-text-muted)]">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
