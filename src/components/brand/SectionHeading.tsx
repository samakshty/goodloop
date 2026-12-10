import { cn } from "@/lib/utils";

/** Eyebrow + serif heading + optional Hindi tagline + description. Use `as` to keep heading levels correct. */
export function SectionHeading({
  eyebrow, title, hindi, description, align = "left", as: Tag = "h2", className,
}: {
  eyebrow?: string; title: React.ReactNode; hindi?: string; description?: React.ReactNode;
  align?: "left" | "center"; as?: "h1" | "h2" | "h3"; className?: string;
}) {
  return (
    <div className={cn("max-w-2xl space-y-3", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && <p className="text-eyebrow">{eyebrow}</p>}
      <Tag className={Tag === "h1" ? "text-h1" : "text-h2"}>{title}</Tag>
      {hindi && <p lang="hi" className="text-lg font-medium text-saffron">{hindi}</p>}
      {description && <p className="text-lead">{description}</p>}
    </div>
  );
}
