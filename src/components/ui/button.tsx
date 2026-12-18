import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest active:scale-[0.985] select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-forest text-cream hover:bg-forest-deep shadow-[0_12px_26px_-16px_rgba(61,79,63,0.9)]",
        secondary:
          "bg-white text-ink border border-line hover:border-sage/70 hover:bg-cream",
        sage: "bg-sage-light text-forest-ink hover:bg-sage-soft",
        ghost: "text-ink/75 hover:bg-sand/60 hover:text-ink",
        outline: "border border-forest/25 text-forest hover:bg-forest/5",
        danger: "bg-[#a2554a] text-white hover:bg-[#8c463c]",
        link: "text-forest underline underline-offset-4 hover:text-forest-deep !px-0 !h-auto",
      },
      size: {
        sm: "h-9 px-3.5 text-[13px] rounded-full",
        md: "h-11 px-5 text-sm rounded-full",
        lg: "h-12 px-6 text-[15px] rounded-full",
        icon: "h-10 w-10 rounded-full",
        iconSm: "h-8 w-8 rounded-full",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  ),
);
Button.displayName = "Button";
