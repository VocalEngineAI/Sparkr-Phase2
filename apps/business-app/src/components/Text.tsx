import React from "react";
import { Text as RNText, type TextProps } from "react-native";
import { cn } from "../lib/utils";

// Drop-in replacement for RN's Text that defaults to DM Sans (font-normal) in ink, so
// screens get the brand type even without explicit classes. Any font-* or text-* class
// passed in via `className` overrides these, since tailwind-merge dedupes the groups.
export default function Text({ className, ...props }: TextProps) {
  return <RNText className={cn("font-normal text-text", className)} {...props} />;
}
