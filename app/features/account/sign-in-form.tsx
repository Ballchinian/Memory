import { Form, type FormErrors, SubmitButton } from "~/components/form";
import { TextField } from "~/components/text-field";

export function SignInForm({ errors }: { errors: FormErrors | undefined }) {
  return (
    <Form errors={errors}>
      <TextField autoComplete="email" label="Email" name="email" type="email" />
      <TextField
        autoComplete="current-password"
        label="Password"
        name="password"
        type="password"
      />
      <SubmitButton>Sign in</SubmitButton>
    </Form>
  );
}
