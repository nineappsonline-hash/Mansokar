/** Normalize search metadata without modifying the authored page copy. */
export function compactMetaDescription(value?: string, limit = 160) {
  const clean = value?.replace(/\s+/g, " ").trim();
  if (!clean || clean.length <= limit) return clean;
  const slice = clean.slice(0, limit - 3);
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace >= Math.floor(limit * 0.69) ? slice.slice(0, lastSpace) : slice)
    .replace(/[،,;: .-]+$/u, "") + "…";
}
