import { createHash } from "node:crypto";
import type { D1Database, Row } from "./d1";
import { renderOrderEmail, type OrderEmailData, type OrderEmailLocale } from "../order-email";
type Sender = {send(input: {to:string;from:{email:string;name:string};subject:string;html:string;text:string}):Promise<unknown>};
export type OrderEmailEnv = {DB:D1Database; EMAIL?:Sender; AUTH_EMAIL_FROM?:string; ORDER_EMAIL_ENABLED?:string; ORDER_EMAIL_ADMIN?:string};
const kind = ["mopc_order_customer","mopc_order_admin"] as const;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validOrderEmail(value:unknown): value is string {
  return typeof value==="string" && value.length<=254 && emailPattern.test(value);
}
const decode = (v: any) => typeof v==="string" ? JSON.parse(v) : v;
const stamp = () => new Date().toISOString();
const idFor = (id:string,k:string) => createHash("sha256").update(id+":"+k).digest("hex");
export function orderMailStatements(db:D1Database,orderId:string,customerEmail:unknown,adminEmail:unknown,locale:unknown,method:unknown) {
  const payload=JSON.stringify({orderId,method:String(method ?? "")});
  const result=[];
  for(const [k,recipient,lang] of [[kind[0],customerEmail,locale==="en"?"en":"ar"],[kind[1],adminEmail,"ar"]] as const) {
    if (!validOrderEmail(recipient)) continue;
    result.push(db.prepare("INSERT INTO notification_outbox(id,kind,recipient,locale,payload) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING").bind(idFor(orderId,k),k,recipient,lang,payload));
  }
  return result;
}
async function getData(db:D1Database,id:string,method:string):Promise<OrderEmailData|null> {
  const order = await db.prepare("SELECT id,order_number,created_at,public_token,customer,shipping,subtotal,discount,shipping_amount,total,payment_method,payment_status,demo FROM orders WHERE id=?").bind(id).first<Row>();
  if (!order || order.demo) return null;
  const items=(await db.prepare("SELECT snapshot,quantity FROM order_items WHERE order_id=? ORDER BY id").bind(id).all<Row>()).results;
  const customer=decode(order.customer), shipping=decode(order.shipping);
  return {id:order.id,number:order.order_number,created:order.created_at,token:order.public_token,customer:{name:customer.name,address:customer.address},shipping:{governorate:shipping.governorate,name:shipping.name},items:items.map(i=>{const s=decode(i.snapshot);return {name:s.name,manufacturer:s.manufacturer,price:Number(s.price),quantity:Number(i.quantity)}}),subtotal:Number(order.subtotal),discount:Number(order.discount),shippingAmount:Number(order.shipping_amount),total:Number(order.total),paymentMethod:order.payment_status==="unpaid"&&order.payment_method==="cod"&&method!=="cod"?method:order.payment_method,paymentStatus:order.payment_status};
}
// Claims are atomic; retries cannot resend a successful message. An interrupted
// send remains "sending" for reconciliation instead of risking duplicate mail.
export async function sendOrderNotifications(env:OrderEmailEnv,orderId:string) {
  if(env.ORDER_EMAIL_ENABLED!=="true"||!env.EMAIL||!env.AUTH_EMAIL_FROM)return;
  const db=env.DB, sender=env.EMAIL, from=env.AUTH_EMAIL_FROM;
  const pending=(await db.prepare("SELECT id,kind,recipient,locale,payload,attempts FROM notification_outbox WHERE status='pending' AND kind IN (?,?) AND json_extract(payload,'$.orderId')=? ORDER BY kind").bind(...kind,orderId).all<Row>()).results;
  await Promise.all(pending.map(async record=>{
    const claim=await db.prepare("UPDATE notification_outbox SET status='sending',attempts=attempts+1,last_error=NULL WHERE id=? AND status='pending' RETURNING id").bind(record.id).first();
    if(!claim)return;
    try {
      const payload=decode(record.payload),admin=record.kind===kind[1];
      const data=await getData(db,orderId,payload.method);
      if(!data||!validOrderEmail(record.recipient))throw Error("invalid_order_email");
      const message=renderOrderEmail(data,record.locale==="en"?"en":"ar",admin);
      await sender.send({to:record.recipient,from:{email:from,name:"MOPC"},...message});
      await db.prepare("UPDATE notification_outbox SET status='sent',sent_at=?,last_error=NULL WHERE id=? AND status='sending'").bind(stamp(),record.id).run();
    } catch(e) {
      // Never log recipient, address, order token, or provider response.
      const code=e&&typeof e==="object"&&"code" in e?String(e.code):"send_failed";
      const safe=/^[A-Z0-9_]{1,80}$/.test(code)?code:"send_failed";
      await db.prepare("UPDATE notification_outbox SET status='failed',last_error=? WHERE id=? AND status='sending'").bind(safe,record.id).run().catch(()=>{});
      console.warn("MOPC order notification failed",safe);
    }
  }));
}
