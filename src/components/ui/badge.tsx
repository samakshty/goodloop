import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors", {
  variants: {
    variant: {
      default: "bg-primary/10 text-primary",
      secondary: "bg-secondary text-secondary-foreground",
      outline: "border text-foreground",
      success: "bg-success/12 text-success",
      warning: "bg-warning/12 text-warning",
      info: "bg-info/12 text-info",
      destructive: "bg-destructive/10 text-destructive",
      "cause-blood": "bg-cause-blood/12 text-cause-blood",
      "cause-food": "bg-cause-food/12 text-cause-food",
      "cause-clothes": "bg-cause-clothes/12 text-cause-clothes",
      "cause-education": "bg-cause-education/12 text-cause-education",
      "cause-environment": "bg-cause-environment/12 text-cause-environment",
      "cause-health": "bg-cause-health/12 text-cause-health",
      "cause-animals": "bg-cause-animals/12 text-cause-animals",
      "cause-community": "bg-cause-community/12 text-cause-community",
    },
  },
  defaultVariants: { variant: "default" },
});

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export { badgeVariants };

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
