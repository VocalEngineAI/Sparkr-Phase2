import { type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";

// Pills: solid brand blue carries white text, a soft grey for the quiet second action,
// coral for anything destructive, green for approve / resolve.
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-blue/40 focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-deep-blue text-white hover:bg-deep-blue-dark",
        secondary: "bg-fill text-ink hover:bg-line/70",
        outline: "border border-line bg-surface text-ink hover:bg-fill",
        ghost: "text-ink hover:bg-fill",
        success: "bg-green text-white hover:bg-green/90",
        destructive: "bg-coral text-white hover:bg-coral/90",
        softDanger: "bg-coral-tint text-coral hover:bg-coral/20",
        onBrand: "bg-white text-deep-blue hover:bg-white/90",
      },
      size: {
        md: "h-11 px-5 text-sm",
        compact: "h-10 px-4 text-sm",
        sm: "h-9 px-3.5 text-[13px]",
        icon: "h-10 w-10 p-0",
        iconSm: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    isLoading?: boolean;
  };

export function Button({ variant, size, isLoading = false, disabled, className, children, type = "button", ...props }: Props) {
  return (
    <button type={type} className={cn(buttonVariants({ variant, size, className }))} disabled={disabled || isLoading} aria-busy={isLoading} {...props}>
      {isLoading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** The coral trash button for a row's delete / remove action. */
export function TrashButton({ className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { "aria-label": string }) {
  return (
    <Button variant="ghost" size="iconSm" className={cn("text-coral hover:bg-coral-tint", className)} {...props}>
      {children ?? <Trash2 size={17} />}
    </Button>
  );
}

/** A plain text link-button, for "View all" and the like. */
export function LinkButton({ className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={cn("inline-flex items-center gap-1 text-sm font-semibold text-deep-blue hover:underline", className)} {...props}>
      {children}
    </button>
  );
}
