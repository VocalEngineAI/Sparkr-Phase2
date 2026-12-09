import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge only knows Tailwind's stock scales, so our theme's own radius tokens
// (tailwind.config.js → borderRadius) have to be registered here. Without this
// `cn("rounded-full", "rounded-card")` keeps both and the pill wins, which turned every
// Button-based card (OptionCard, FeatureCard, CampaignCard…) into a stadium shape.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["card", "band", "tile"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
