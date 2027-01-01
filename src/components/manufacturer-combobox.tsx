"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export function ManufacturerCombobox({
  value,
  onChange,
  manufacturers,
}: {
  value: string;
  onChange: (next: string) => void;
  manufacturers: string[];
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const normalized = value.trim().toLocaleLowerCase();
  const unique = useMemo(
    () =>
      [
        ...new Map(
          manufacturers
            .filter(Boolean)
            .map((name) => [name.trim().toLocaleLowerCase(), name.trim()]),
        ).values(),
      ].sort((a, b) => a.localeCompare(b, "ar")),
    [manufacturers],
  );
  const exact = unique.find((name) => name.toLocaleLowerCase() === normalized);
  const matches = unique
    .filter((name) => name.toLocaleLowerCase().includes(normalized))
    .slice(0, 60);
  const options = [
    ...matches.map((name) => ({ label: name, value: name, isNew: false })),
    ...(normalized && !exact
      ? [
          {
            label: `إضافة «${value.trim()}» كشركة جديدة`,
            value: value.trim(),
            isNew: true,
          },
        ]
      : []),
  ];
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  function choose(name: string) {
    onChange(name);
    setOpen(false);
    setActive(0);
  }
  return (
    <div ref={root} style={{ position: "relative", width: "100%" }}>
      <label
        htmlFor={listId + "-input"}
        style={{ display: "block", marginBottom: 7 }}
      >
        الشركة المصنعة
      </label>
      <div style={{ position: "relative" }}>
        <input
          ref={input}
          id={listId + "-input"}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            open && options.length
              ? listId + "-option-" + Math.min(active, options.length - 1)
              : undefined
          }
          required
          maxLength={100}
          autoComplete="off"
          placeholder="ابحث عن الشركة أو اكتب اسم شركة جديدة"
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              return;
            }
            if (event.key === "ArrowDown") {
              event.preventDefault();
              if (!open) setOpen(true);
              else
                setActive((current) =>
                  Math.min(current + 1, options.length - 1),
                );
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((current) => Math.max(0, current - 1));
            }
            if (event.key === "Enter" && open && options.length) {
              event.preventDefault();
              choose(options[Math.min(active, options.length - 1)].value);
            }
          }}
          onBlur={() => {
            if (exact && exact !== value) onChange(exact);
          }}
          style={{ width: "100%", paddingInlineEnd: 40 }}
        />
        <button
          type="button"
          aria-label={open ? "إغلاق قائمة الشركات" : "عرض الشركات المصنعة"}
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            input.current?.focus();
          }}
          style={{
            position: "absolute",
            insetInlineEnd: 7,
            top: "50%",
            transform: "translateY(-50%)",
            border: 0,
            background: "transparent",
            color: "var(--light, #334155)",
            padding: 7,
            cursor: "pointer",
            fontSize: 14,
          }}
        >
          ▾
        </button>
      </div>
      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="الشركات المصنعة المطابقة"
          style={{
            position: "absolute",
            insetInline: 0,
            top: "100%",
            marginTop: 5,
            background: "var(--surface, #fff)",
            zIndex: 80,
            border: "1px solid var(--border, #d8dee7)",
            borderRadius: 10,
            boxShadow: "0 12px 26px rgba(15,23,42,.14)",
            maxHeight: 240,
            overflowY: "auto",
            padding: 4,
          }}
        >
          {options.map((option, index) => (
            <button
              key={option.isNew ? "new" : option.value}
              type="button"
              role="option"
              id={listId + "-option-" + index}
              aria-selected={active === index}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(option.value)}
              style={{
                display: "block",
                width: "100%",
                textAlign: "start",
                border: 0,
                borderRadius: 7,
                padding: "10px 12px",
                background:
                  index === active ? "var(--elevated, #f1f5f9)" : "transparent",
                color: option.isNew
                  ? "var(--success, #166534)"
                  : "var(--light, #172b3d)",
                fontWeight: option.isNew ? 700 : 500,
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              {option.label}
            </button>
          ))}
          {!options.length && (
            <p
              style={{
                padding: 12,
                margin: 0,
                color: "var(--muted, #64748b)",
                fontSize: 13,
              }}
            >
              مفيش شركات مطابقة
            </p>
          )}
        </div>
      )}
      {!!normalized && !exact && !open && (
        <small style={{ display: "block", marginTop: 6, color: "#475569" }}>
          الشركة الجديدة «{value.trim()}» هتتضاف تلقائيًا عند حفظ المنتج.
        </small>
      )}
    </div>
  );
}
