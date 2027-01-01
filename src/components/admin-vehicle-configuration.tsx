"use client";
import { useState } from "react";
import { ApiForm } from "./forms";
import { targetBrands } from "@/lib/vehicle-coverage";
import {
  fuelTypes,
  inductionTypes,
  transmissionTypes,
} from "@/lib/vehicle-input";

type Model = { id: string; brand: string; name: { en: string } };
type Generation = {
  id: string;
  model_id: string;
  name: string;
  year_start: number;
  year_end: number | null;
};
export function VehicleConfigurationEditor({
  initial,
  models,
  generations,
  fixedModel = false,
}: {
  initial: Record<string, any>;
  models: Model[];
  generations: Generation[];
  fixedModel?: boolean;
}) {
  const [value, setValue] = useState(initial);
  const [brand, setBrand] = useState(
    models.find((m) => m.id === initial.model_id)?.brand ?? "opel",
  );
  const set = (key: string, next: unknown) =>
    setValue((v: typeof initial) => ({ ...v, [key]: next }));
  const input = (
    key: string,
    label: string,
    numeric = false,
    required = false,
  ) => (
    <label key={key}>
      {label}
      <input
        type={numeric ? "number" : "text"}
        value={value[key] ?? ""}
        required={required}
        min={numeric ? (key === "year" ? 1950 : 1) : undefined}
        max={numeric ? (key === "year" ? 2100 : 20000) : undefined}
        onChange={(e) =>
          set(
            key,
            numeric
              ? e.target.value === ""
                ? null
                : Number(e.target.value)
              : e.target.value,
          )
        }
      />
    </label>
  );
  const select = (key: string, label: string, options: readonly string[]) => (
    <label key={key}>
      {label}
      <select
        value={value[key] ?? ""}
        onChange={(e) => set(key, e.target.value || null)}
      >
        <option value="">غير محدد</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
  const matchingModels = models.filter((m) => m.brand === brand);
  return (
    <section className="panel stack">
      <h2>{initial.engine ? "تعديل السنة والمحرك" : "إضافة سنة ومحرك"}</h2>

      <ApiForm
        action="admin-vehicle"
        label="حفظ المواصفة"
        extra={{ json: JSON.stringify(value) }}
      >
        {!fixedModel && input("id", "رقم المواصفة", false, true)}
        {!fixedModel && (
          <>
            <label>
              ماركة العربية
              <select
                value={brand}
                onChange={(e) => {
                  setBrand(e.target.value);
                  setValue({
                    ...value,
                    model_id:
                      models.find((m) => m.brand === e.target.value)?.id ?? "",
                    generation_id: null,
                  });
                }}
              >
                {targetBrands.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              الموديل
              <select
                required
                value={value.model_id ?? ""}
                onChange={(e) =>
                  setValue({
                    ...value,
                    model_id: e.target.value,
                    generation_id: null,
                  })
                }
              >
                <option value="">اختار موديل</option>
                {matchingModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name.en}
                  </option>
                ))}
              </select>
            </label>
            {!matchingModels.length && <p>أضف موديل للماركة الأول.</p>}
          </>
        )}
        <div className="two">
          {input("year", "السنة", true, true)}
          {input("engine", "المحرك (مثال: 1.4 T)", false, true)}
        </div>
        <details>
          <summary>مواصفات إضافية (اختياري)</summary>
          <div className="stack">
            <label>
              الجيل / كود الشاسيه
              <select
                value={value.generation_id ?? ""}
                onChange={(e) => set("generation_id", e.target.value || null)}
              >
                <option value="">غير محدد</option>
                {generations
                  .filter((g) => g.model_id === value.model_id)
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} · {g.year_start}–{g.year_end ?? "الآن"}
                    </option>
                  ))}
              </select>
            </label>
            {input("engine_capacity", "سعة المحرك (CC)", true)}
            {select("fuel_type", "نوع الوقود", fuelTypes)}
            {select("forced_induction", "نوع الشحن", inductionTypes)}
            {input("engine_code", "كود المحرك")}
            {select("transmission", "الفتيس", transmissionTypes)}
            {input("body", "نوع الهيكل")}
            {input("trim", "الفئة")}
          </div>
        </details>
      </ApiForm>
    </section>
  );
}
