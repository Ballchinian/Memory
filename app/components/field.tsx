import { createContext, type ReactNode, useContext } from "react";
import { FieldError, Label, Text } from "react-aria-components";
import "./field.css";

export type FieldErrors = Record<string, string[]>;
export type FieldText = { label: string; description?: string };

type FieldLayoutProps = FieldText & { errors: string[]; children: ReactNode };

// React Aria clears its own errors on blur, moving the button a click is aimed at.
export const FieldErrorsContext = createContext<FieldErrors>({});

export function useFieldErrors(name: string | undefined): string[] {
  const errors = useContext(FieldErrorsContext);
  return (name && errors[name]) || [];
}

export function FieldLayout(props: FieldLayoutProps) {
  const { label, description, errors, children } = props;
  return (
    <>
      <Label className="field-label">{label}</Label>
      {description && (
        <Text className="field-description" slot="description">
          {description}
        </Text>
      )}
      {children}
      <FieldError className="field-error">{errors.join(" ")}</FieldError>
    </>
  );
}
