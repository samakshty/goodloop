import * as React from "react";
import { cn } from "@/lib/utils";

const cardVariants = {
  default: "border bg-card shadow-soft",
  elevated: "border bg-card shadow-lift",
  soft: "border-transparent bg-secondary/70",
  glass: "border-white/40 bg-white/60 shadow-soft backdrop-blur-md dark:border-white/10 dark:bg-white/5",
  warm: "border-accent bg-gradient-to-br from-accent/70 to-card shadow-soft",
} as const;

const Card = ({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: keyof typeof cardVariants }) => (
  <div className={cn("rounded-2xl text-card-foreground transition-all duration-300 [a:hover_&]:-translate-y-1 [a:hover_&]:border-primary/30 [a:hover_&]:shadow-lift motion-reduce:[a:hover_&]:translate-y-0", cardVariants[variant], className)} {...props} />
);
const CardHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />
);
// Renders an h3 by default; pass `as="h2"` where the card sits directly under the page's h1 so headings don't skip a level.
const CardTitle = ({
  className,
  as: Tag = "h3",
  ...props
}: React.HTMLAttributes<HTMLHeadingElement> & { as?: "h1" | "h2" | "h3" | "h4" }) => (
  <Tag className={cn("text-xl font-heading font-semibold leading-tight tracking-tight", className)} {...props} />
);
const CardDescription = ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn("text-sm text-muted-foreground", className)} {...props} />
);
const CardContent = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("p-6 pt-0", className)} {...props} />
);
const CardFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex items-center p-6 pt-0", className)} {...props} />
);

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
