import {
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
  Input,
  TextArea,
} from "react-aria-components";
import { FieldLayout, type FieldText, useFieldErrors } from "./field";
import "./text-field.css";

type TextFieldProps = Omit<AriaTextFieldProps, "className" | "children"> &
  FieldText & { multiline?: boolean };

export function TextField({
  label,
  description,
  multiline = false,
  ...props
}: TextFieldProps) {
  const errors = useFieldErrors(props.name);
  return (
    <AriaTextField {...props} className="field" isInvalid={errors.length > 0}>
      <FieldLayout
        errors={errors}
        label={label}
        {...(description && { description })}
      >
        {multiline ? (
          <TextArea className="field-control writing-area" />
        ) : (
          <Input className="field-control" />
        )}
      </FieldLayout>
    </AriaTextField>
  );
}
