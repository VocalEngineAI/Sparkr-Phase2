import React from "react";
import { Button, type ButtonProps } from "@sparkr/ui/components/ui/button";
import { Text } from "@sparkr/ui/components/ui/text";
import { cn } from "@sparkr/ui/lib/utils";

// The app's main call to action: full-width blue pill with a white bold label.
export default function PrimaryButton({ label, className, ...props }: ButtonProps & { label: string }) {
  return (
    <Button {...props} size="lg" className={cn("w-full", className)}>
      <Text className="text-base font-bold">{label}</Text>
    </Button>
  );
}
