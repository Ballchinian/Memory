import { Form, type FormErrors, SubmitButton } from "~/components/form";
import { TextField } from "~/components/text-field";

export function TopicForm({ errors }: { errors: FormErrors | undefined }) {
  return (
    <Form errors={errors}>
      <TextField
        autoComplete="off"
        description="For example, European capitals"
        label="Topic name"
        name="name"
      />
      <SubmitButton>Create topic</SubmitButton>
    </Form>
  );
}
