import { normalize, type Product } from "./catalog";
import type { CardCarCatalog } from "./product-card-vehicles";
import { targetModel } from "./vehicle-coverage";

export function yearTerms(raw: string) {
  const words = raw.slice(0, 100).replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632))
    .trim().split(/\s+/);
  const years = words.filter(word => /^(19[5-9]\d|20\d{2}|2100)$/.test(word));
  // Leave bare four-digit references, ranges and embedded part numbers alone.
  if (years.length !== 1 || !words.some(w => /[a-zA-Zء-ي]/.test(w))) return;
  return { year: Number(years[0]), words: words.filter(w => w !== years[0]) };
}

export function vehicleTerms(input: NonNullable<ReturnType<typeof yearTerms>>, catalog: CardCarCatalog) {
  const words = input.words.filter(w => !["سعر","اسعار","موديل","سنة","price","for"].includes(normalize(w)));
  const keys = words.map(normalize);
  function find(label?: string) {
    const value = normalize(label || "");
    if (!value) return;
    for (let i = 0; i < keys.length; i++) {
      for (let n = 1; n <= Math.min(4, keys.length - i); n++) {
        if (keys.slice(i,i+n).join("") === value) return { i, n };
      }
    }
  }
  function remove(hit: {i:number; n:number}) {
    keys.splice(hit.i,hit.n);
    words.splice(hit.i,hit.n);
  }
  let make: string | undefined, model: string | undefined;
  for (const b of catalog.brands) {
    const hit = find(b.ar) || find(b.name) || find(b.slug);
    if (hit) { make = b.slug; remove(hit); break; }
  }
  const candidates = catalog.models.flatMap(m => {
    if (make && m.brand !== make) return [];
    const aliases = [m.name.ar, m.name.en, m.slug.replaceAll("-", " "), targetModel(m.brand,m.slug)?.name.ar];
    if (m.brand === "opel" && m.slug === "astra-j") aliases.push("استرا جي");
    return aliases.flatMap(a => {
      if (!a || (!make && /^\d+$/.test(a))) return [];
      const hit = find(a);
      return hit ? [{...hit, m, length: normalize(a).length}] : [];
    });
  }).sort((a,b) => b.length - a.length);
  const best = candidates[0];
  if (best && !candidates.some(c => c.length === best.length && c.m.brand !== best.m.brand)) {
    make = best.m.brand;
    model = best.m.slug;
    remove(best);
  }
  const pads = keys.includes("تيل") || (keys.includes("brake") && keys.some(k => /^pads?$/.test(k)));
  const position = pads ? keys.find(k => ["امامي","خلفي","front","rear"].includes(k)) : undefined;
  const rest = words.filter((_,i) => !["تيل","فرامل","brake","pads","pad",position].includes(keys[i]));
  const query = pads && !rest.length ? "تيل" : words.join(" ");
  return { year: input.year, make, model, query, position: query === "تيل" ? position : undefined };
}

export function matchesPosition(p: Product, position: string) {
  return (position === "front" || position === "امامي" ? /امامي|front/ : /خلفي|rear/)
    .test(normalize(p.name.ar + " " + p.name.en));
}
