import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { activityInput,activityPage,sourceFromReferrer } from "../src/lib/store-activity";
import { recordStoreActivity,storeActivityReport } from "../src/lib/native/store-activity";
import type { D1Database,D1Statement,Value } from "../src/lib/native/d1";
test("privacy-safe traffic source categories and input",()=>{
  assert.equal(sourceFromReferrer("https://chatgpt.com/c/private-chat","mopc.store"),"ai_referral");
  assert.equal(sourceFromReferrer("https://www.google.com.eg/search?q=private","mopc.store"),"organic");
  assert.equal(sourceFromReferrer("https://gemini.google.com/app","mopc.store"),"ai_referral");
  assert.equal(sourceFromReferrer("https://google.com.evil.example/","mopc.store"),"referral");
  assert.equal(activityPage("/ar/order/confirmation/"+"a".repeat(64)),null);
  assert.equal(activityPage("/en/account"),null);
  assert.equal(activityPage("/ar/track-order"),null);
  assert.equal(activityPage("/ar/brands/opel/astra-h"),"model");
  const base={event:"page_view",source:"organic",locale:"ar",page:"home"};
  assert.ok(activityInput.safeParse(base).success);
  for(const extra of [{email:"fake@example.com"},{path:"/order/confirmation/token"},{event:"purchase"},{source:"https://private.invalid"}])assert.equal(activityInput.safeParse({...base,...extra}).success,false);
});
test("event aggregation and real order attribution excludes demo and cancelled",async()=>{
  const sql=new DatabaseSync(":memory:");
  for(const f of ["0001_schema.sql","0002_runtime.sql","0004_store_activity.sql","0004_store_activity.sql"])sql.exec(readFileSync("cloudflare-native/"+f,"utf8"));
  const make=(query:string,args:Value[]=[]):D1Statement=>{
    const stmt=sql.prepare(query);
    return {bind:(...v)=>make(query,v),all:async()=>({success:true,results:stmt.all(...args as any[]) as any}),first:async()=>stmt.get(...args as any[]) as any??null,run:async()=>({success:true,meta:{changes:Number(stmt.run(...args as any[]).changes)}})};
  };
  const db={prepare:make,batch:async()=>{throw Error("unexpected")}} as D1Database;
  const event={event:"page_view",source:"organic",locale:"ar",page:"home"} as const;
  await recordStoreActivity(db,event);await recordStoreActivity(db,event);
  const insert=sql.prepare("INSERT INTO orders(id,public_token,idempotency_key,request_hash,customer,shipping,subtotal,discount,shipping_amount,total,demo,status,payment_status,order_number) VALUES(?,?,?,?,?,'{}',100,0,0,100,?,?,?,?)");
  for(const [id,source,demo,status,pay] of [["a","organic",0,"delivered","paid"],["b","organic",0,"cancelled","paid"],["c","organic",1,"delivered","paid"],["d","ai_referral",0,"confirmed","unpaid"],["e",null,0,"confirmed","unpaid"]] as const) insert.run(id,id.repeat(64),id,id,JSON.stringify(source?{activity_source:source}:{}),demo,status,pay,id);
  const report=await storeActivityReport(db);
  assert.equal(report.events[0].count,2);
  assert.deepEqual({...report.orders.find(x=>x.source==="organic")},{source:"organic",orders:1,paid_orders:1,paid_total:100});
  assert.equal(report.orders.find(x=>x.source==="ai_referral")?.paid_orders,0);
  assert.equal(report.orders.find(x=>x.source==="unattributed")?.orders,1);
});
