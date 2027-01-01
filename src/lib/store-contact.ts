import { z } from "zod";
const phone = z.string().trim().max(25).transform(value => value.replace(/[\s()-]/g, "")).pipe(z.string().regex(/^(?:\+20[1-9]\d{8,9})?$/));
const profile = (hosts: string[]) => z.string().trim().max(500).refine(value => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && hosts.includes(url.hostname) && !url.port && !url.username && !url.password && url.pathname !== "/";
  } catch { return false; }
}).transform(value => {
  if (!value) return "";
  const url = new URL(value);
  url.hash = "";
  return url.toString();
});
const supportFields = {
  phone: phone.optional(),
  whatsapp: phone.optional(),
  email: z.string().trim().max(254).pipe(z.union([z.literal(""), z.email()])).optional(),
  facebook: profile(["facebook.com", "www.facebook.com", "m.facebook.com"]).optional(),
  instagram: profile(["instagram.com", "www.instagram.com"]).optional(),
};
export const storeSupportInput = z.object(supportFields);
export type StoreSupport = z.infer<typeof storeSupportInput>;
export function cleanStoreSupport(input: unknown): StoreSupport {
  const result = storeSupportInput.safeParse(input);
  return result.success ? result.data : {};
}
