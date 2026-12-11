import { cn } from "../../lib/utils";
import { Platform, TextInput } from "react-native";
import { colors } from "../../theme";

// White rounded field with a hairline border, DM Sans text, blue focus ring on web.
function Input({ className, ...props }: React.ComponentProps<typeof TextInput> & React.RefAttributes<TextInput>) {
  return (
    <TextInput
      placeholderTextColor={colors.textMuted}
      className={cn(
        "border-border bg-surface text-text font-normal flex h-12 w-full min-w-0 flex-row items-center rounded-2xl border px-4 text-base leading-5 sm:h-10",
        props.editable === false &&
          cn("opacity-50", Platform.select({ web: "disabled:pointer-events-none disabled:cursor-not-allowed" })),
        Platform.select({
          web: cn(
            "placeholder:text-textMuted selection:bg-primaryDeep selection:text-white outline-none transition-[color,box-shadow] md:text-sm",
            "focus-visible:border-primaryDeep focus-visible:ring-primaryDeep/30 focus-visible:ring-[3px]",
            "aria-invalid:ring-warning/20 aria-invalid:border-warning"
          ),
        }),
        className
      )}
      {...props}
    />
  );
}

export { Input };
