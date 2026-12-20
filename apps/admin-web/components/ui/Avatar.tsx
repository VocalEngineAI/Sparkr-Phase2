/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/cn";
import { initialsOf } from "@/lib/format";

type Props = {
  name: string;
  /** A logo or photo; initials are drawn when there isn't one. */
  src?: string;
  size?: "sm" | "md" | "lg";
  tone?: "brand" | "tint" | "gold" | "coral" | "green" | "ink";
  /** Square with rounded corners (a business logo) rather than a circle (a person). */
  square?: boolean;
  className?: string;
};

const SIZE = { sm: "h-8 w-8 text-[11px]", md: "h-10 w-10 text-xs", lg: "h-14 w-14 text-base" };
const TONE = {
  brand: "bg-deep-blue text-white",
  tint: "bg-deep-blue-tint text-deep-blue",
  gold: "bg-gold-tint text-gold",
  coral: "bg-coral-tint text-coral",
  green: "bg-green-tint text-green",
  ink: "bg-ink text-white",
};

/** Initials in a brand-coloured circle, or the picture when there is one. */
export function Avatar({ name, src, size = "md", tone = "tint", square = false, className }: Props) {
  const shape = square ? "rounded-[10px]" : "rounded-full";
  if (src) {
    return <img src={src} alt="" className={cn("shrink-0 object-cover", SIZE[size], shape, className)} />;
  }
  return (
    <span className={cn("flex shrink-0 items-center justify-center font-bold", SIZE[size], shape, TONE[tone], className)} aria-hidden="true">
      {initialsOf(name)}
    </span>
  );
}
