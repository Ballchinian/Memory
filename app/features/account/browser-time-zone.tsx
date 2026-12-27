import { useSyncExternalStore } from "react";

const neverChanges = () => () => {};
const readTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function BrowserTimeZone() {
  const timeZone = useSyncExternalStore(neverChanges, readTimeZone, () => "");
  return <input name="timeZone" type="hidden" value={timeZone} />;
}
