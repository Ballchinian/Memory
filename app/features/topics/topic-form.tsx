import {
  type FormErrors,
  SubmitButton,
  TextField,
} from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";

export function TopicForm({ errors }: { errors: FormErrors | undefined }) {
  return (
    <RouterForm errors={errors}>
      <TextField
        autoComplete="off"
        description="For example, European capitals"
        label="Topic name"
        name="name"
      />
      <SubmitButton>Create topic</SubmitButton>
    </RouterForm>
  );
}
