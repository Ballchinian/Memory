import {
  createContext,
  type FormEvent,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
} from "react";
import { useNavigation, useSubmit } from "react-router";
import { Button, type ButtonProps } from "./button";
import { type FieldErrors, FieldErrorsContext } from "./field";
import "./form.css";

export type FormErrors = {
  form?: string;
  fields?: FieldErrors;
};

type FormProps = {
  children: ReactNode;
  errors?: FormErrors | undefined;
  action?: string;
  onSend?: (fields: FormData) => void;
};

const PendingContext = createContext(false);

export function Form({ children, errors, action, onSend }: FormProps) {
  const form = useFocusOnError(errors);
  const { isPending, send } = useSendOnce();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { submitter } = event.nativeEvent as SubmitEvent;
    const fields = new FormData(event.currentTarget, submitter);
    onSend?.(fields);
    void send(fields, action);
  }

  return (
    <form
      className="form"
      method="post"
      {...(action && { action })}
      ref={form}
      noValidate
      onSubmit={handleSubmit}
    >
      <FormError>{errors?.form}</FormError>
      <FieldErrorsContext value={errors?.fields ?? {}}>
        <PendingContext value={isPending}>{children}</PendingContext>
      </FieldErrorsContext>
    </form>
  );
}

export function SubmitButton(props: Omit<ButtonProps, "type">) {
  const isPending = useContext(PendingContext);
  return (
    <Button {...props} type="submit" data-sending={isPending || undefined} />
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return children ? (
    <p className="form-error" role="alert">
      {children}
    </p>
  ) : null;
}

function useFocusOnError(errors: FormErrors | undefined) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!errors?.fields) return;
    form.current
      ?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid] button")
      ?.focus();
  }, [errors]);
  return form;
}

function useSendOnce() {
  const submit = useSubmit();
  const isPending = useNavigation().formData !== undefined;
  const isSending = useRef(false);

  async function send(fields: FormData, action?: string) {
    if (isSending.current) return;
    isSending.current = true;
    try {
      await submit(fields, { method: "post", ...(action && { action }) });
    } finally {
      isSending.current = false;
    }
  }
  return { isPending, send };
}
