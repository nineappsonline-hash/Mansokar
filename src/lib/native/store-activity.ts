import type { D1Database } from "./d1";
import { activityInput,type ActivityInput } from "../store-activity";
export async function recordStoreActivity(db:D1Database,input:ActivityInput) {
  const x=activityInput.parse(input);
  await db.prepare("INSERT INTO store_activity_daily(day,event,source,locale,page,count) VALUES(strftime('%Y-%m-%d','now'),?,?,?,?,1) ON CONFLICT(day,event,source,locale,page) DO UPDATE SET count=count+1").bind(x.event,x.source,x.locale,x.page).run();
}
export async function storeActivityReport(db:D1Database) {
  const from = new Date(Date.now()-27*86400000).toISOString().slice(0,10);
  const events = await db.prepare("SELECT event,source,SUM(count) AS count FROM store_activity_daily WHERE day>=? GROUP BY event,source ORDER BY event,source").bind(from).all<{event:string;source:string;count:number}>();
  const orders = await db.prepare("SELECT CASE WHEN json_extract(customer,'$.activity_source') IN ('organic','ai_referral','referral','direct','unknown') THEN json_extract(customer,'$.activity_source') ELSE 'unattributed' END AS source,COUNT(*) AS orders, SUM(CASE WHEN payment_status='paid' THEN 1 ELSE 0 END) AS paid_orders, SUM(CASE WHEN payment_status='paid' AND status NOT IN ('cancelled','returned') THEN total ELSE 0 END) AS paid_total FROM orders WHERE demo=0 AND created_at>=? AND status NOT IN ('cancelled','returned') GROUP BY source").bind(from).all<{source:string;orders:number;paid_orders:number;paid_total:number}>();
  return {from,events:events.results,orders:orders.results};
}
