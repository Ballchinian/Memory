import { TextField } from "~/components/text-field";
import { minPasswordLength } from "~/domain/account";

export function NewPasswordField({ label }: { label: string }) {
  return (
    <TextField
      autoComplete="new-password"
      description={`At least ${minPasswordLength} characters.`}
      label={label}
      name="password"
      type="password"
    />
  );
}
