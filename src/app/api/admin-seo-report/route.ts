import { requireAdmin } from "@/lib/db";
import { seoHealthData } from "@/lib/seo-health-data";
import { csvReport, sortedSeoRemediationRows, SEO_PRIORITY_MAKES, filterSeoRemediationRows } from "@/lib/seo-health";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const params = new URL(request.url).searchParams;
    const make = params.get("make") || "all";
    const priority = params.get("priority") || "all";
    const issue = params.get("issue") || "";
    const query = (params.get("q") || "").trim().toLocaleLowerCase();
    const indexability = params.get("indexability") || "all";
    if (!["all", "priority", "unassigned", ...SEO_PRIORITY_MAKES].includes(make) ||
        !["all", "P1", "P2", "P3"].includes(priority) ||
        !["all", "blocked_ar", "blocked_en", "eligible_ar"].includes(indexability) ||
        issue.length > 80 || query.length > 100 ||
        (issue && !/^[a-z_]+$/.test(issue))) {
      return Response.json({ error: "Invalid SEO report filters" }, {
        status: 400, headers: { "Cache-Control": "private, no-store" },
      });
    }
    const rows = filterSeoRemediationRows(await seoHealthData(), {
      make, priority, issue, query, indexability,
    });
    return new Response(csvReport(sortedSeoRemediationRows(rows)), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `attachment; filename="mopc-seo-audit-${make}-${priority}.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return Response.json(
      { error: "Administrator access required or report unavailable" },
      {
        status:
          error instanceof Error &&
          ["Unauthorized", "Forbidden"].includes(error.message)
            ? 401
            : 503,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }
}
