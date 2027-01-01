import {
  type FormErrors,
  SubmitButton,
  TextField,
} from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";

export function SignInForm({ errors }: { errors: FormErrors | undefined }) {
  return (
    <RouterForm errors={errors}>
      <TextField autoComplete="email" label="Email" name="email" type="email" />
      <TextField
        autoComplete="current-password"
        label="Password"
        name="password"
        type="password"
      />
      <SubmitButton>Sign in</SubmitButton>
    </RouterForm>
  );
}
