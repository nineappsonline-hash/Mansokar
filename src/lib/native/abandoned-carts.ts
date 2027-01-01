import { randomBytes } from "node:crypto";
import type { D1Database, Row, Value } from "./d1";
import { validOrderEmail } from "./order-email";
import { renderCartEmail } from "../cart-email";
const twoHours=2*60*60*1000, day=24*60*60*1000;
const iso=(ms:number)=>new Date(ms).toISOString();
const token=()=>randomBytes(32).toString("hex");
const couponAlphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const shortCoupon=()=>Array.from(randomBytes(6),b=>couponAlphabet[b&31]).join("");
const query=(db:D1Database,sql:string,...args:Value[])=>db.prepare(sql).bind(...args);
export type RecoveryEnv={DB:D1Database;RESEND_API_KEY?:string;CART_EMAIL_FROM?:string};
type Snapshot={id:string;qty:number;name:{ar?:string;en?:string};price:number};
export async function saveRecoveryCart(db:D1Database,input:{id:string;items:{id:string;qty:number}[];locale:"ar"|"en";email?:string;optIn?:boolean;userId?:string;allowAnonymous:boolean},now=Date.now()){
  const {id,locale,userId}=input;
  const existing=await query(db,"SELECT * FROM abandoned_carts WHERE id=?",id).first<Row>();
  // Never reactivate an already submitted order from a delayed browser request.
  if(existing?.status==="recovered")return;
  if(input.optIn===false&&existing?.email){
    await query(db,"UPDATE abandoned_carts SET consent_at=NULL WHERE id=?",id).run();
  }
  if(!input.items.length){
    await query(db,"UPDATE abandoned_carts SET status='cleared',updated_at=?,consent_at=NULL,email=NULL,items='[]',subtotal=0 WHERE id=? AND status='active'",iso(now),id).run();
    return;
  }
  const email=input.optIn&&validOrderEmail(input.email)?input.email.trim().toLowerCase():null;
  if(!email&&!userId&&!input.allowAnonymous&&!(existing?.consent_at&&input.optIn===undefined)){
    if(existing?.status==="active"&&!existing.consent_at)await query(db,"DELETE FROM abandoned_carts WHERE id=? AND status='active'",id).run();
    return;
  }
  const products=(await query(db,"SELECT id,name,coalesce(sale,price) price FROM products WHERE status='published' AND orderable=1 AND demo=0 AND id IN (SELECT value FROM json_each(?))",JSON.stringify(input.items.map(i=>i.id))).all<Row>()).results;
  const byId=new Map(products.map(p=>[p.id,p]));
  const items:Snapshot[]=input.items.filter(i=>byId.has(i.id)).map(i=>({id:i.id,qty:i.qty,name:JSON.parse(byId.get(i.id)!.name),price:Number(byId.get(i.id)!.price)}));
  if(!items.length)return;
  const subtotal=items.reduce((sum,i)=>sum+i.qty*i.price,0);
  const consent=email&&!(await query(db,"SELECT email FROM cart_email_optouts WHERE email=?",email).first())?iso(now):null;
  // Undefined optIn preserves explicit consent already saved for this browser cart;
  // false explicitly revokes it. A changed email needs a fresh checked box.
  const savedEmail=input.optIn===undefined?existing?.email??null:consent?email:null;
  const savedConsent=input.optIn===undefined?existing?.consent_at??null:existing?.email===savedEmail&&existing?.consent_at&&consent?existing.consent_at:consent;

  await query(db,`INSERT INTO abandoned_carts(id,user_id,email,consent_at,locale,items,subtotal,updated_at)
    VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET user_id=excluded.user_id,email=CASE WHEN ?=1 THEN abandoned_carts.email ELSE excluded.email END,
    consent_at=CASE WHEN ?=1 THEN abandoned_carts.consent_at ELSE excluded.consent_at END,locale=excluded.locale,items=excluded.items,subtotal=excluded.subtotal,updated_at=excluded.updated_at,status='active'
    WHERE abandoned_carts.status IN ('active','cleared')`,id,userId??null,savedEmail,savedConsent,locale,JSON.stringify(items),subtotal,iso(now),Number(input.optIn===undefined),Number(input.optIn===undefined)).run();
}
export function markCartRecovered(db:D1Database,id:string|null,userId:string|null,email:string|null,orderId:string,stamp:string){
  return query(db,`UPDATE abandoned_carts SET status='recovered',order_id=? WHERE status IN ('active','sending','sent','failed')
    AND ((? IS NOT NULL AND id=?) OR (? IS NOT NULL AND user_id=?) OR (? IS NOT NULL AND email=? COLLATE NOCASE))`,orderId,id,id,userId,userId,email,email);
}
export async function listAbandonedCarts(db:D1Database,now=Date.now(),page=1){
  const cutoff=iso(now-twoHours);
  const summary=await query(db,`SELECT count(*) total,
    coalesce(sum(CASE WHEN status IN ('active','sending','sent','failed') THEN subtotal ELSE 0 END),0) value,
    coalesce(sum(CASE WHEN sent_at IS NOT NULL THEN 1 ELSE 0 END),0) sent,
    coalesce(sum(CASE WHEN status='recovered' AND sent_at IS NOT NULL THEN 1 ELSE 0 END),0) recovered
    FROM abandoned_carts WHERE (updated_at<=? AND status='active') OR status IN ('sending','sent','failed','unsubscribed') OR (status='recovered' AND (sent_at IS NOT NULL OR EXISTS(SELECT 1 FROM orders o WHERE o.id=abandoned_carts.order_id AND (julianday(o.created_at)-julianday(abandoned_carts.updated_at))*24>=2)))`,cutoff).first<Row>();
  const rows=(await query(db,`SELECT id,email,items,subtotal,updated_at,status,code,sent_at,expires_at,order_id,error_code,consent_at
    FROM abandoned_carts WHERE (updated_at<=? AND status='active') OR status IN ('sending','sent','failed','unsubscribed') OR (status='recovered' AND (sent_at IS NOT NULL OR EXISTS(SELECT 1 FROM orders o WHERE o.id=abandoned_carts.order_id AND (julianday(o.created_at)-julianday(abandoned_carts.updated_at))*24>=2)))
    ORDER BY updated_at DESC LIMIT 50 OFFSET ?`,cutoff,(page-1)*50).all<Row>()).results;
  return {summary:summary??{},rows};
}
export async function restoreCart(db:D1Database,key:string,now=Date.now()){
  const row=await query(db,"SELECT items,code,email FROM abandoned_carts WHERE recovery_token=? AND expires_at>? AND status IN ('sending','sent')",key,iso(now)).first<Row>();
  if(!row)return null;
  return {items:(JSON.parse(row.items) as Snapshot[]).map(i=>({id:i.id,qty:i.qty})),code:row.code,email:row.email};
}
export async function unsubscribeCart(db:D1Database,key:string,now=Date.now()){
  const row=await query(db,"SELECT email FROM abandoned_carts WHERE unsubscribe_token=?",key).first<Row>();
  if(!row?.email)return false;
  await db.batch([
    query(db,"INSERT INTO cart_email_optouts(email,created_at) VALUES(?,?) ON CONFLICT(email) DO NOTHING",row.email,iso(now)),
    query(db,"UPDATE abandoned_carts SET consent_at=NULL,status=CASE WHEN status='active' THEN 'unsubscribed' ELSE status END WHERE email=? COLLATE NOCASE",row.email)
  ]);
  return true;
}
export async function processAbandonedCarts(env:RecoveryEnv,now=Date.now(),send=fetch){
  const db=env.DB;
  await query(db,"DELETE FROM abandoned_carts WHERE status IN ('active','cleared') AND code IS NULL AND updated_at<?",iso(now-30*day)).run();
  await query(db,"UPDATE abandoned_carts SET items='[]',user_id=NULL,email=NULL WHERE updated_at<? AND code IS NULL AND status='recovered' AND email IS NOT NULL",iso(now-90*day)).run();
  // No marketing provider configured: never issue codes or call transactional Cloudflare Email.
  if(!env.RESEND_API_KEY||!env.CART_EMAIL_FROM)return {configured:false,sent:0,failed:0};
  const cutoff=iso(now-twoHours), oldest=iso(now-day), stamp=iso(now);
  const due=(await query(db,`SELECT * FROM abandoned_carts a WHERE status='active' AND consent_at IS NOT NULL AND email IS NOT NULL
    AND updated_at<=? AND updated_at>=? AND NOT EXISTS(SELECT 1 FROM cart_email_optouts o WHERE o.email=a.email)
    AND NOT EXISTS(SELECT 1 FROM abandoned_carts b WHERE b.email=a.email AND b.id<>a.id AND (b.status='sending' OR b.sent_at>=?))
    AND NOT EXISTS(SELECT 1 FROM orders o WHERE o.demo=0 AND o.created_at>=a.updated_at AND (o.user_id=a.user_id OR lower(json_extract(o.customer,'$.email'))=a.email))
    ORDER BY updated_at ASC LIMIT 10`,cutoff,oldest,oldest).all<Row>()).results;
  let sent=0,failed=0;
  for(const cart of due){
    const products=(await query(db,"SELECT id FROM products WHERE status='published' AND orderable=1 AND demo=0 AND id IN (SELECT json_extract(value,'$.id') FROM json_each(?))",cart.items).all<Row>()).results;
    if(!products.length)continue;
    const code=shortCoupon(), recovery=token(), unsubscribe=token(), expiry=iso(now+day);
    if(await query(db,"SELECT code FROM coupons WHERE code=?",code).first())continue;
    // Claim and create the real coupon atomically; the guard stops concurrent runs
    // or newer customer activity from generating a second offer.
    try{
      await db.batch([
        query(db,`UPDATE abandoned_carts SET status='sending',code=?,recovery_token=?,unsubscribe_token=?,expires_at=?
          WHERE id=? AND status='active' AND updated_at=? AND consent_at IS NOT NULL
          AND NOT EXISTS(SELECT 1 FROM cart_email_optouts WHERE email=?)
          AND NOT EXISTS(SELECT 1 FROM abandoned_carts b WHERE b.email=? AND b.id<>? AND (b.status='sending' OR b.sent_at>=?))
          AND NOT EXISTS(SELECT 1 FROM orders o WHERE o.demo=0 AND o.created_at>=? AND (o.user_id=? OR lower(json_extract(o.customer,'$.email'))=?))`,code,recovery,unsubscribe,expiry,cart.id,cart.updated_at,cart.email,cart.email,cart.id,oldest,cart.updated_at,cart.user_id,cart.email),
        query(db,`INSERT INTO coupons(code,kind,amount,starts_at,ends_at,max_redemptions,per_customer_limit)
          SELECT ?,'percentage',5,?,?,1,1 WHERE EXISTS(SELECT 1 FROM abandoned_carts WHERE id=? AND code=? AND status='sending')`,code,stamp,expiry,cart.id,code)
      ]);
      const claimed=await query(db,"SELECT id FROM abandoned_carts WHERE id=? AND code=? AND status='sending' AND consent_at IS NOT NULL",cart.id,code).first();
      if(!claimed)continue;
      const message=renderCartEmail({code,recovery,unsubscribe,items:JSON.parse(cart.items),locale:cart.locale});
      const response=await send("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"mopc-cart/"+cart.id},body:JSON.stringify({from:env.CART_EMAIL_FROM,to:[cart.email],...message,headers:{"List-Unsubscribe":"<https://mopc.store/api/cart-recovery/unsubscribe?token="+unsubscribe+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"}})});
      const result=await response.json() as {id?:string};
      if(!response.ok||!result.id)throw Error("provider_"+response.status);
      await query(db,"UPDATE abandoned_carts SET status=CASE WHEN status='sending' THEN 'sent' ELSE status END,sent_at=?,provider_id=? WHERE id=? AND code=?",stamp,result.id,cart.id,code).run();
      sent++;
    }catch(e){
      const reason=e instanceof Error&&/^provider_\d+$/.test(e.message)?e.message:"send_failed";
      await query(db,"UPDATE abandoned_carts SET status='failed',error_code=? WHERE id=? AND code=? AND status='sending'",reason,cart.id,code).run().catch(()=>{});
      failed++;
    }
  }
  return {configured:true,sent,failed};
}
