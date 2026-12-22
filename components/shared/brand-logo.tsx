import { cn } from "@/lib/utils";

export interface BrandLogoProps {
  showTagline?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export function BrandLogo({
  showTagline = false,
  size = "md",
  className,
}: BrandLogoProps) {
  const iconSize = size === "sm" ? "h-8 w-8" : "h-9 w-9";

  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center rounded-[11px] border border-[rgba(139,124,255,0.35)] bg-gradient-to-br from-[#171f36] to-[#0c111e] shadow-[0_6px_20px_-6px_rgba(139,124,255,0.48),inset_0_1px_0_rgba(255,255,255,0.16)]",
          iconSize
        )}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="h-5 w-5"
        >
          <defs>
            <linearGradient id="sos-logo-grad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8B7CFF" />
              <stop offset="100%" stopColor="#55C8E8" />
            </linearGradient>
          </defs>
          <path
            d="M10.5 11.25C10.5 9.73122 11.7312 8.5 13.25 8.5H20.25C21.2165 8.5 22 9.2835 22 10.25C22 11.2165 21.2165 12 20.25 12H14.25C13.5596 12 13 12.5596 13 13.25C13 13.9404 13.5596 14.5 14.25 14.5H18.75C20.5449 14.5 22 15.9551 22 17.75V18.75C22 20.8211 20.3211 22.5 18.25 22.5H11.25C10.2835 22.5 9.5 21.7165 9.5 20.75C9.5 19.7835 10.2835 19 11.25 19H17.75C18.4404 19 19 18.4404 19 17.75C19 17.0596 18.4404 16.5 17.75 16.5H13.75C11.9551 16.5 10.5 15.0449 10.5 13.25V11.25Z"
            fill="url(#sos-logo-grad)"
          />
          <circle cx="21.75" cy="9.25" r="1.5" fill="#55C8E8" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className="text-[15px] font-bold tracking-tight text-[var(--sos-text-primary)]">
          Student
          <span className="bg-gradient-to-r from-[#a79bff] to-[#4cd3f5] bg-clip-text text-transparent">
            OS
          </span>
        </span>
        {showTagline ? (
          <span className="mt-1 text-[11px] font-medium text-[var(--sos-text-secondary)]">
            Your college. One workspace.
          </span>
        ) : null}
      </div>
    </div>
  );
}
