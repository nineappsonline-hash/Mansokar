export type ProductApplication = { model_id: string; years: number[] };
export function readApplications(
  specs: Record<string, string> = {},
): ProductApplication[] {
  return Object.entries(specs)
    .filter(([key]) => key.startsWith("car_years:"))
    .map(([key, value]) => ({
      model_id: key.slice(10),
      years: value
        .split(",")
        .map(Number)
        .filter(
          (year) => Number.isInteger(year) && year >= 1950 && year <= 2100,
        ),
    }));
}
export function applicationSpecs(
  specs: Record<string, string>,
  applications: ProductApplication[],
) {
  return {
    ...Object.fromEntries(
      Object.entries(specs).filter(([key]) => !key.startsWith("car_years:")),
    ),
    ...Object.fromEntries(
      applications
        
        .map((a) => [
          `car_years:${a.model_id}`,
          [...new Set(a.years)].sort((a, b) => a - b).join(","),
        ]),
    ),
  };
}

/** Display evidence only: a model year is not proof of engine/trim fitment. */
export type FitmentEvidence = "unselected" | "recorded-year" | "model-only" | "unconfirmed";
export function fitmentEvidence(
  specs: Record<string, string>,
  modelId?: string,
  year?: number,
  exactConfiguration = false,
): FitmentEvidence {
  if (!modelId) return "unselected";
  if (exactConfiguration && year) return "recorded-year";
  const app = readApplications(specs).find((entry) => entry.model_id === modelId);
  if (!app) return "unconfirmed";
  if (!year || !app.years.length) return "model-only";
  return app.years.includes(year) ? "recorded-year" : "unconfirmed";
}
