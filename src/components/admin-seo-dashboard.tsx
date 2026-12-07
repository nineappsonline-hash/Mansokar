"use client";
import { useState } from "react";
import Link from "next/link";
import type { SeoHealthRow } from "@/lib/seo-health";
export function AdminSeoDashboard({ rows }: { rows: SeoHealthRow[] }) {
  const [q, setQ] = useState(""),
    [issue, setIssue] = useState(""),
    [priority, setPriority] = useState(""),
    [page, setPage] = useState(1);
  const filtered = rows.filter(
    (r) =>
      (r.name + " " + r.sku).toLowerCase().includes(q.toLowerCase()) &&
      (!issue || r.issues.includes(issue)) &&
      (!priority || r.priority === priority),
  ).sort((a, b) => {
    const order = { P1: 0, P2: 1, P3: 2 };
    return order[a.priority] - order[b.priority] ||
      b.issues.length - a.issues.length ||
      a.name.localeCompare(b.name);
  });
  const issues = [...new Set(rows.flatMap((r) => r.issues))].sort();
  return (
    <section className="panel stack">
      <h2>Product SEO remediation</h2>
      <p>
        Fix P1 published products first (missing photos, fitment evidence, part
        numbers, price, or indexable Arabic names). P2 covers translation,
        duplicates and stock data. Priority is a remediation queue, not an
        estimate of Google rankings or sales demand. Unknown fitment and
        inventory are never guessed.
      </p>
      <div className="filters">
        <label>
          Find product or SKU
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          Issue
          <select
            value={issue}
            onChange={(e) => {
              setIssue(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All products</option>
            {issues.map((v) => (
              <option key={v} value={v}>
                {v.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Fix first
          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All priorities</option>
            <option value="P1">P1 · Critical catalog gaps</option>
            <option value="P2">P2 · Search improvements</option>
            <option value="P3">P3 · Other / unpublished</option>
          </select>
        </label>
        <a className="button secondary" href="/api/admin-seo-report">
          Export SEO audit CSV
        </a>
      </div>
      <p>
        {filtered.length} matching products ·{" "}
        {rows.filter((r) => r.priority === "P1").length} P1 ·{" "}
        {rows.filter((r) => r.priority === "P2").length} P2 ·{" "}
        {rows.filter((r) => r.eligibleAr).length} Arabic-eligible ·{" "}
        {rows.filter((r) => r.eligibleEn).length} English-eligible
      </p>
      {filtered.slice((page - 1) * 25, page * 25).map((r) => (
        <article key={r.id} className="panel stack">
          <h3>
            <Link href={`/admin?module=products&id=${r.id}`}>
              {r.sku} · {r.name}
            </Link>
          </h3>
          <p>
            {r.priority} priority · {r.score}/100 completeness · {r.status} · {r.photoCount} photos ·
            Last content update: {r.updatedAt || "unknown for legacy records"}
          </p>
          <p>
            {r.issues.map((v) => v.replaceAll("_", " ")).join(" · ") ||
              "No detected data gaps"}
          </p>
          <details>
            <summary>Canonical and search preview</summary>
            <p dir="rtl" lang="ar">
              {r.title}
            </p>
            <p dir="rtl" lang="ar">
              {r.description}
            </p>
            <p style={{ overflowWrap: "anywhere" }}>{r.canonical}</p>
            <p>
              Locale eligibility: Arabic {r.eligibleAr ? "yes" : "no"} · English{" "}
              {r.eligibleEn ? "yes" : "no"}. Final indexability also depends on
              launch approval and public host configuration.
            </p>
          </details>
          <div className="admin-nav">
            <Link href={`/admin?module=products&id=${r.id}&tab=photos`}>
              Photos
            </Link>
            <Link href={`/admin?module=products&id=${r.id}&tab=vehicles`}>
              Cars & years
            </Link>
            <Link href={`/admin?module=products&id=${r.id}`}>
              Details & optional SEO overrides
            </Link>
          </div>
        </article>
      ))}
      <div className="admin-nav">
        <button
          className="button secondary"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </button>
        <span>
          Page {page} / {Math.max(1, Math.ceil(filtered.length / 25))}
        </span>
        <button
          className="button secondary"
          disabled={page * 25 >= filtered.length}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}
