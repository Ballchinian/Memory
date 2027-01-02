import { Button, ButtonRow, Dialog, SubmitButton } from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";
import { type ReactNode, useState } from "react";

type ConfirmDeleteProps = { thing: "card" | "topic"; children: ReactNode };

export function ConfirmDelete({ thing, children }: ConfirmDeleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <div>
      <Button onPress={() => setIsOpen(true)} variant="secondary">
        {`Delete ${thing}`}
      </Button>
      <Dialog isOpen={isOpen} onClose={close} title={`Delete this ${thing}?`}>
        {children}
        <RouterForm>
          <input name="intent" type="hidden" value="delete" />
          <ButtonRow>
            <Button onPress={close} variant="secondary">
              {`Keep ${thing}`}
            </Button>
            <SubmitButton variant="danger">{`Delete ${thing}`}</SubmitButton>
          </ButtonRow>
        </RouterForm>
      </Dialog>
    </div>
  );
}
