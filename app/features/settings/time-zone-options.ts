const cityAndPlace = (timeZone: string) => {
  const parts = timeZone.replaceAll("_", " ").split("/");
  const city = parts.pop();
  return parts.length > 0 ? `${city} (${parts.join(", ")})` : timeZone;
};

export function timeZoneOptions(current: string) {
  const names = new Set([
    ...Intl.supportedValuesOf("timeZone"),
    "UTC",
    current,
  ]);
  return [...names]
    .map((id) => ({ id, label: cityAndPlace(id) }))
    .sort((a, b) => a.label.localeCompare(b.label, "en"));
}
