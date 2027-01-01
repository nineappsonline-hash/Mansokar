import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { storeSupportInput, cleanStoreSupport } from "../src/lib/store-contact";
import { saveOrderFeedback, recentOrderFeedback, storedOrderFeedback, feedbackInput } from "../src/lib/native/order-feedback";
import type { D1Database, D1Statement, Value } from "../src/lib/native/d1";
import { siteIdentity } from "../src/lib/site-identity";

test("official channels are optional, validated and used in supported schema",()=>{
  assert.deepEqual(cleanStoreSupport(undefined),{});
  const valid=storeSupportInput.parse({phone:"+20 100 000 0000",whatsapp:"",email:"help@example.com",facebook:"https://www.facebook.com/example",instagram:""});
  assert.equal(valid.phone,"+201000000000");
  for(const data of [{phone:"javascript:alert(1)"},{facebook:"https://facebook.com.evil.test/a"},{email:"test@example.com\nBcc: test@example.com"},{instagram:"http://instagram.com/x"}]) assert.equal(storeSupportInput.safeParse(data).success,false);
  const graph=siteIdentity("https://mopc.store","MOPC","en",valid)["@graph"][0] as Record<string, unknown>;
  assert.equal(graph.telephone,valid.phone);
  assert.deepEqual(graph.sameAs,[valid.facebook]);
});
test("verified feedback requires a delivered real order and is unique",async()=>{
  const sql=new DatabaseSync(":memory:");
  sql.exec("PRAGMA foreign_keys=ON");
  for(const f of ["0001_schema.sql","0002_runtime.sql","0003_order_feedback.sql","0003_order_feedback.sql"]) sql.exec(readFileSync("cloudflare-native/"+f,"utf8"));
  const make=(query:string,args:Value[]=[]):D1Statement=>{
    const stmt=sql.prepare(query);
    return {bind:(...v)=>make(query,v),all:async()=>({success:true,results:stmt.all(...args as any[]) as any}),first:async()=>stmt.get(...args as any[]) as any??null,run:async()=>({success:true,meta:{changes:Number(stmt.run(...args as any[]).changes)}})};
  };
  const db={prepare:make,batch:async()=>{throw Error("unexpected")}} as D1Database;
  const insert=sql.prepare("INSERT INTO orders(id,public_token,idempotency_key,request_hash,customer,shipping,subtotal,discount,shipping_amount,total,demo,status,order_number) VALUES(?,?,?,?,'{}','{}',1,0,0,1,?,?,?)");
  for(const [id,status,demo] of [["a","delivered",0],["b","shipped",0],["c","delivered",1]] as const) insert.run(id,id.repeat(64),id,id,demo,status,id);
  const submit=(id:string,rating=5)=>saveOrderFeedback(db,{token:id.repeat(64),rating,comment:"Test"});
  assert.equal(await submit("b"),"ineligible");
  assert.equal(await submit("c"),"ineligible");
  assert.equal(await submit("d"),"ineligible");
  assert.equal(await submit("a"),"saved");
  assert.equal(await submit("a",2),"already");
  assert.equal((await recentOrderFeedback(db))?.[0].rating,5);
  assert.ok(await storedOrderFeedback(db,"a"));
  assert.equal(feedbackInput.safeParse({token:"a".repeat(64),rating:6}).success,false);
  assert.equal(feedbackInput.safeParse({token:"not-a-token",rating:5}).success,false);
  assert.equal(feedbackInput.safeParse({token:"a".repeat(64),rating:5,comment:"x".repeat(1001)}).success,false);
});
