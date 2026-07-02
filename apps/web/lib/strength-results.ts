export function formatStrengthResultType(type: string) {
  return type
    .replace(/_/g, " ")
    .replace(/^\w/, (char) => char.toUpperCase());
}

export function primaryStrengthResultValue(resultData: Record<string, unknown>) {
  const value = resultData.average
    ?? resultData.wilks
    ?? resultData.dots
    ?? resultData.paceFormatted
    ?? null;

  if (typeof value === "number") return String(Math.round(value * 10) / 10);
  if (typeof value === "string" && value.trim()) return value;
  return "Saved";
}
