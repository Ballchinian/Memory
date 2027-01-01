import { type FormErrors, Select, SubmitButton } from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";

type Option = { id: string; label: string };

type SettingsFormProps = {
  settings: { targetRecall: number; timeZone: string };
  targetRecalls: number[];
  timeZones: Option[];
  errors: FormErrors | undefined;
};

export function SettingsForm(props: SettingsFormProps) {
  const { settings, targetRecalls, timeZones, errors } = props;
  return (
    <RouterForm errors={errors}>
      <Select
        defaultValue={String(settings.targetRecall)}
        description="How much you want to remember when a card comes back. Higher means more reviews."
        label="Target recall"
        name="targetRecall"
        options={targetRecalls.map((recall) => ({
          id: String(recall),
          label: `${Math.round(recall * 100)}%`,
        }))}
      />
      <Select
        defaultValue={settings.timeZone}
        description="Decides when your day starts. Type a city to find it in the list."
        label="Time zone"
        name="timeZone"
        options={timeZones}
      />
      <SubmitButton>Save settings</SubmitButton>
    </RouterForm>
  );
}
