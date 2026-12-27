import {
  Select as AriaSelect,
  type SelectProps as AriaSelectProps,
  Button,
  ListBox,
  ListBoxItem,
  Popover,
  SelectValue,
} from "react-aria-components";
import { FieldLayout, type FieldText, useFieldErrors } from "./field";
import "./select.css";

const tallestList = 320;

type Option = { id: string; label: string };

type SelectProps = Omit<
  AriaSelectProps<Option>,
  "className" | "children" | "placeholder"
> &
  FieldText & { options: Option[] };

export function Select({ label, description, options, ...props }: SelectProps) {
  const errors = useFieldErrors(props.name);
  return (
    <AriaSelect {...props} className="field" isInvalid={errors.length > 0}>
      <FieldLayout
        errors={errors}
        label={label}
        {...(description && { description })}
      >
        <Button className="field-control select-button">
          <SelectValue />
          <svg aria-hidden="true" width="12" height="8" viewBox="0 0 12 8">
            <path
              d="M1 1l5 5 5-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
        </Button>
      </FieldLayout>
      <Popover className="select-options" maxHeight={tallestList}>
        <ListBox items={options}>
          {(option) => (
            <ListBoxItem className="select-option">{option.label}</ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </AriaSelect>
  );
}
