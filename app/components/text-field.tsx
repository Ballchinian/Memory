import {
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
  Input,
  TextArea,
} from "react-aria-components";
import { FieldLayout, type FieldText } from "./field";
import "./text-field.css";

type TextFieldProps = Omit<AriaTextFieldProps, "className" | "children"> &
  FieldText & { multiline?: boolean };

export function TextField({
  label,
  description,
  multiline = false,
  ...props
}: TextFieldProps) {
  return (
    <AriaTextField {...props} className="field">
      <FieldLayout label={label} {...(description && { description })}>
        {multiline ? (
          <TextArea className="field-control writing-area" />
        ) : (
          <Input className="field-control" />
        )}
      </FieldLayout>
    </AriaTextField>
  );
}
