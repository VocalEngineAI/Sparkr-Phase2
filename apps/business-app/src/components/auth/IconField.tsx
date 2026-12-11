import React from "react";
import Field, { type FieldProps } from "@sparkr/ui/components/Field";

// The auth cards' underlined field: a thin wrapper over the app's one `Field` so the sign-up,
// login and profile screens keep their imports. `placeholder` is the floating label; pass
// `hint` for the example text shown once it lifts.
export default function IconField(props: Omit<FieldProps, "variant">) {
  return <Field variant="underline" {...props} />;
}
