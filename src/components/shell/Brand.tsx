import { cn } from "@/lib/utils";

/** Official CodeBrave assets (from codebrave.org), served from /public/brand. */
export const BRAND_ASSET = (file: string) => `${import.meta.env.BASE_URL}brand/${file}`;

/** The CodeBrave mark (pixel bracket) on the deep CodeBrave green tile. */
export function BrandMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-lg bg-cb-deep", className)} style={{ width: size, height: size }} aria-hidden>
      <img src={BRAND_ASSET("codebrave-mark-white.png")} alt="" style={{ width: size * 0.62, height: size * 0.62 }} />
    </span>
  );
}

/** Full CodeBrave wordmark. `tone="light"` = white logo (dark backgrounds); `tone="dark"` = black logo (light backgrounds). */
export function Logo({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  return <img src={BRAND_ASSET("codebrave-logo-white.png")} alt="CodeBrave" className={cn("h-6 w-auto", tone === "dark" && "logo-dark", className)} />;
}

export function Brand({ sub, dark = true }: { sub?: string; dark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark />
      <div className="leading-tight">
        <p className={cn("text-[15px] font-semibold tracking-tight", dark ? "text-white" : "text-fg")}>CodeBrave</p>
        {sub && <p className={cn("text-[11px]", dark ? "text-white/55" : "text-muted")}>{sub}</p>}
      </div>
    </div>
  );
}
