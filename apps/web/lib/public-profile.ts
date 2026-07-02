export function sanitizeSlug(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30)
    .replace(/-$/g, "");
}

export function isValidPublicSlug(input: string) {
  return /^[a-z0-9][a-z0-9-]{2,29}$/.test(input);
}
