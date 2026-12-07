import { requireAdmin, allRows } from "@/lib/db";
import { enforceRate } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
const csv = (value: unknown): string => {
  const raw = String(value ?? "");
  // Prevent spreadsheet formula injection when CSV is opened in Excel.
  const safe = /^[\s]*[=+@\-]/.test(raw) ? "'" + raw : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
};
const document = (headers: string[], rows: unknown[][]) =>
  "\uFEFF" + [headers, ...rows].map(row => row.map(csv).join(",")).join("\r\n");
export async function GET(request: Request) {
  try {
    await requireAdmin();
    await enforceRate(request, "admin-operations-export", 10);
    const view = new URL(request.url).searchParams.get("view");
    if (!["payments", "inventory", "audit"].includes(view ?? "")) {
      return Response.json({ error: "Invalid report" }, { status: 400 });
    }
    let headers: string[] = [];
    let rows: unknown[][] = [];
    if (view === "inventory") {
      const [products, counts] = await Promise.all([
        allRows<{id:string;sku:string;name:{ar?:string;en?:string};manufacturer:string;status:string;demo:boolean}>("products","id,sku,name,manufacturer,status,demo",{demo:false}),
        allRows<{product_id:string;quantity:number|null;low_stock_threshold:number;updated_at:string}>("product_inventory","product_id,quantity,low_stock_threshold,updated_at"),
      ]);
      const stock = new Map(counts.map(c => [c.product_id,c]));
      headers = ["SKU","Product","Brand","Publish status","Available quantity","Low stock threshold","Updated at"];
      rows = products.map(p => {
        const q = stock.get(p.id);
        return [p.sku,p.name?.ar || p.name?.en || "",p.manufacturer,p.status,q?.quantity ?? "",q?.low_stock_threshold ?? 5,q?.updated_at ?? ""];
      });
    } else if (view === "payments") {
      const [transfers,payments,orders] = await Promise.all([
        allRows<{order_id:string;method:string;reference:string;amount:number;status:string;created_at:string}>("manual_transfers","order_id,method,reference,amount,status,created_at"),
        allRows<{order_id:string;provider:string;reference:string;amount:number;status:string;created_at:string}>("payments","order_id,provider,reference,amount,status,created_at"),
        allRows<{id:string;order_number:string;demo:boolean;payment_status:string}>("orders","id,order_number,demo,payment_status",{demo:false}),
      ]);
      const byId = new Map(orders.map(o => [o.id,o]));
      headers = ["Order","Type","Provider","Amount EGP","Transaction status","Order payment status","Created at"];
      rows = [...transfers.map(t => ({...t,type:"manual",provider:t.method})),...payments.map(p => ({...p,type:"gateway"}))]
        .filter(r => byId.has(r.order_id))
        .sort((a,b) => b.created_at.localeCompare(a.created_at))
        .map(r => [byId.get(r.order_id)?.order_number ?? "",r.type,r.provider,(r.amount/100).toFixed(2),r.status,byId.get(r.order_id)?.payment_status ?? "",r.created_at]);
    } else {
      const events = await allRows<{user_id:string|null;action:string;created_at:string;details:Record<string,unknown>}>("admin_audit_logs","id,user_id,action,details,created_at");
      headers = ["Timestamp","Action","Actor","Record"];
      rows = events.sort((a,b) => b.created_at.localeCompare(a.created_at)).map(e => [
        e.created_at,e.action,e.user_id ?? "system",String(e.details?.record ?? e.details?.product_id ?? "").slice(0,100),
      ]);
    }
    return new Response(document(headers,rows),{
      headers:{
        "Content-Type":"text/csv; charset=utf-8",
        "Content-Disposition":`attachment; filename="mopc-${view}-report.csv"`,
        "Cache-Control":"private, no-store",
        "X-Content-Type-Options":"nosniff",
      },
    });
  } catch (error) {
    const message=error instanceof Error?error.message:"";
    const denied=message==="Unauthorized"||message==="Forbidden";
    return Response.json({error:denied?"Administrator access required":"Report unavailable"},{status:denied?401:503,headers:{"Cache-Control":"private, no-store"}});
  }
}
