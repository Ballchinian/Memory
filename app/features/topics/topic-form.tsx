import {
  type FormErrors,
  SubmitButton,
  TextField,
} from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";

type TopicFormProps = {
  errors: FormErrors | undefined;
  submitLabel: string;
  name?: string;
};

export function TopicForm({ errors, submitLabel, name = "" }: TopicFormProps) {
  return (
    <RouterForm errors={errors}>
      <TextField
        autoComplete="off"
        defaultValue={name}
        description="For example, European capitals"
        label="Topic name"
        name="name"
      />
      <SubmitButton>{submitLabel}</SubmitButton>
    </RouterForm>
  );
}
