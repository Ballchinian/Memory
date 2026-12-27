import type { ReactNode } from "react";
import { FieldError, Label, Text } from "react-aria-components";
import "./field.css";

export type FieldText = { label: string; hint?: string };

export function FieldLayout({
  label,
  hint,
  children,
}: FieldText & { children: ReactNode }) {
  return (
    <>
      <Label className="field-label">{label}</Label>
      {hint && (
        <Text className="field-hint" slot="description">
          {hint}
        </Text>
      )}
      {children}
      <FieldError className="field-error" />
    </>
  );
}
