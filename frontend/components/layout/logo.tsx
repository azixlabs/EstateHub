import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="5" className="fill-ink" />
      <path d="M8 23V14.2L16 8l8 6.2V23" fill="none" stroke="#B89B72" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M13 23v-5.5a3 3 0 0 1 6 0V23" fill="none" stroke="#fff" strokeWidth="1.8" />
    </svg>
  );
}

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)} aria-label="EstateHub — на главную">
      <LogoMark className="transition-transform duration-500 group-hover:rotate-[-4deg]" />
      <span className={cn("font-display text-[1.35rem] font-semibold tracking-tight", light ? "text-white" : "text-ink")}>
        Estate<span className="text-gold">Hub</span>
      </span>
    </Link>
  );
}
