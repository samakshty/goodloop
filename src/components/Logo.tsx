import Image from "next/image";
import { cn } from "@/lib/utils";

/** GoodLoop mark (public/icons/logo.png). Not square, so it is fitted inside the given box. */
export function LogoMark({ className }: { className?: string }) {
  return <Image src="/icons/logo.png" alt="" width={442} height={366} sizes="64px" priority className={cn("h-8 w-8 object-contain", className)} />;
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-heading text-xl font-semibold tracking-tight", className)}>
      <LogoMark />
      <span>Good<span className="text-primary">Loop</span></span>
    </span>
  );
}
