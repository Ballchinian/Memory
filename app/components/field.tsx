import type { ReactNode } from "react";
import { FieldError, Label, Text } from "react-aria-components";
import "./field.css";

export type FieldText = { label: string; description?: string };

export function FieldLayout({
  label,
  description,
  children,
}: FieldText & { children: ReactNode }) {
  return (
    <>
      <Label className="field-label">{label}</Label>
      {description && (
        <Text className="field-description" slot="description">
          {description}
        </Text>
      )}
      {children}
      <FieldError className="field-error" />
    </>
  );
}
