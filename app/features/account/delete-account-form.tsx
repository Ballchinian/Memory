import {
  type FormErrors,
  SubmitButton,
  TextField,
} from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";

export function DeleteAccountForm({
  errors,
}: {
  errors: FormErrors | undefined;
}) {
  return (
    <RouterForm errors={errors}>
      <TextField
        autoComplete="current-password"
        label="Password"
        name="password"
        type="password"
      />
      <SubmitButton variant="danger">Delete account</SubmitButton>
    </RouterForm>
  );
}
