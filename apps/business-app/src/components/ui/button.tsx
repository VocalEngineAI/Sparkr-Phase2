import { TextClassContext } from "@/src/components/ui/text";
import { cn } from "@/src/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { Platform, Pressable } from "react-native";

// Pill buttons, as in the sample: a blue pill with white text is the one call to action
// on a screen; `secondary` is the light-blue tonal pill, `outline` a white pill with a
// hairline, `ghost` text-only, `destructive` coral.
const buttonVariants = cva(
  cn(
    "group shrink-0 flex-row items-center justify-center gap-2 rounded-full shadow-none",
    Platform.select({
      web: "focus-visible:border-primaryDeep focus-visible:ring-primaryDeep/40 aria-invalid:ring-warning/20 aria-invalid:border-warning whitespace-nowrap outline-none transition-all focus-visible:ring-[3px] disabled:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    })
  ),
  {
    variants: {
      variant: {
        default: cn("bg-primaryDeep active:bg-primaryDark", Platform.select({ web: "hover:bg-primaryDark" })),
        destructive: cn("bg-warning active:bg-warning/90", Platform.select({ web: "hover:bg-warning/90" })),
        outline: cn("border-border bg-surface active:bg-muted border", Platform.select({ web: "hover:bg-muted" })),
        secondary: cn("bg-primaryTint active:bg-primaryTint/70", Platform.select({ web: "hover:bg-primaryTint/70" })),
        ghost: cn("active:bg-muted", Platform.select({ web: "hover:bg-muted" })),
        link: "",
      },
      size: {
        default: cn("h-12 px-5", Platform.select({ web: "has-[>svg]:px-4" })),
        sm: cn("h-9 gap-1.5 px-4", Platform.select({ web: "has-[>svg]:px-3" })),
        lg: cn("h-14 px-7", Platform.select({ web: "has-[>svg]:px-5" })),
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const buttonTextVariants = cva(
  cn("text-text text-[15px] font-semibold", Platform.select({ web: "pointer-events-none transition-colors" })),
  {
    variants: {
      variant: {
        default: "text-white",
        destructive: "text-white",
        outline: cn("text-text group-active:text-text", Platform.select({ web: "group-hover:text-text" })),
        secondary: "text-primaryDeep",
        ghost: "text-text group-active:text-text",
        link: cn(
          "text-primaryDeep group-active:underline",
          Platform.select({ web: "underline-offset-4 hover:underline group-hover:underline" })
        ),
      },
      size: {
        default: "",
        sm: "text-sm",
        lg: "text-base",
        icon: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

type ButtonProps = React.ComponentProps<typeof Pressable> &
  React.RefAttributes<typeof Pressable> &
  VariantProps<typeof buttonVariants>;

function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <TextClassContext.Provider value={buttonTextVariants({ variant, size })}>
      <Pressable
        className={cn(props.disabled && "opacity-50", buttonVariants({ variant, size }), className)}
        role="button"
        {...props}
      />
    </TextClassContext.Provider>
  );
}

export { Button, buttonTextVariants, buttonVariants };
export type { ButtonProps };
