/** Return only a relative, canonical order path; never navigate to a pasted host. */
export function privateOrderPath(input: string, currentOrigin: string): string | null {
  const value = input.trim();
  if (!value || value.length > 500) return null;
  try {
    const origin = new URL(currentOrigin).origin;
    const url = new URL(value, origin);
    const validOrigin = url.origin === origin ||
      url.origin === "https://mopc.store" ||
      url.origin === "https://www.mopc.store";
    if (!validOrigin || url.username || url.password || url.search || url.hash) return null;
    if (!/^\/(ar|en)\/order\/confirmation\/[a-f0-9]{64}\/?$/.test(url.pathname)) return null;
    if (!value.startsWith("https://") && !value.startsWith("http://") && !value.startsWith("/")) return null;
    return url.pathname.replace(/\/$/, "");
  } catch { return null; }
}
