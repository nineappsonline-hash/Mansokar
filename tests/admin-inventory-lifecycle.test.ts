import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const orderId = "00000000-0000-4000-8000-000000000901";
const anotherOrder = "00000000-0000-4000-8000-000000000902";
const migration = readFileSync("supabase/migrations/20261207183000_mopc_atomic_order_inventory_reservations.sql","utf8");
const inspection = readFileSync("supabase/migrations/20261207185000_mopc_returned_orders_require_inspection.sql","utf8");
async function fixture(quantity: number | null = 10) {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;");
  await db.exec(`
    create table public.products(id text primary key);
    create table public.orders(id uuid primary key,status text not null,demo boolean not null default false);
    create table public.order_items(order_id uuid not null references public.orders(id),product_id text not null references public.products(id),quantity integer not null);
    create table public.product_inventory(product_id text primary key references public.products(id),
      quantity integer,low_stock_threshold integer not null default 5,updated_at timestamptz default now());
    insert into public.products values('p1'),('p2');
    insert into public.orders values('${orderId}','pending_confirmation',false);
    insert into public.order_items values('${orderId}','p1',2);
    insert into public.order_items values('${orderId}','p1',1);
    insert into public.order_items values('${orderId}','p2',1);
  `);
  await db.query("insert into public.product_inventory(product_id,quantity) values('p1',$1)",[quantity]);
  await db.exec(migration);
  await db.exec(inspection);
  return db;
}
async function stock(db: PGlite) {
  const s = await db.query<{quantity:number|null}>("select quantity from public.product_inventory where product_id='p1'");
  return s.rows[0].quantity;
}
async function count(db: PGlite) {
  const r = await db.query("select * from public.order_inventory_reservations");
  return r.rows.length;
}
test("confirm reserves aggregate quantity once; next status does not repeat deduction", async () => {
  const db = await fixture();
  try {
    await db.query("update public.orders set status='confirmed' where id=$1",[orderId]);
    assert.equal(await stock(db),7);
    assert.equal(await count(db),1);
    await db.query("update public.orders set status='processing' where id=$1",[orderId]);
    assert.equal(await stock(db),7);
    assert.equal(await count(db),1);
  } finally {await db.close();}
});
test("cancel releases reservation once, subsequent updates do not duplicate",async()=>{
  const db=await fixture();
  try {
    await db.query("update public.orders set status='confirmed' where id=$1",[orderId]);
    await db.query("update public.orders set status='cancelled' where id=$1",[orderId]);
    assert.equal(await stock(db),10);
    await db.query("update public.orders set status='cancelled' where id=$1",[orderId]);
    assert.equal(await stock(db),10);
    const r=await db.query<{released_at:string|null}>("select released_at from public.order_inventory_reservations");
    assert.ok(r.rows[0].released_at);
  } finally {await db.close();}
});
test("insufficient counted stock rolls back order confirmation",async()=>{
  const db=await fixture(2);
  try {
    await assert.rejects(db.query("update public.orders set status='confirmed' where id=$1",[orderId]),/Insufficient counted inventory/);
    assert.equal(await stock(db),2);
    assert.equal(await count(db),0);
    const r=await db.query<{status:string}>("select status from public.orders where id=$1",[orderId]);
    assert.equal(r.rows[0].status,"pending_confirmation");
  } finally {await db.close();}
});
test("unknown stock is not guessed or decremented",async()=>{
  const db=await fixture(null);
  try {
    await db.query("update public.orders set status='confirmed' where id=$1",[orderId]);
    assert.equal(await stock(db),null);
    assert.equal(await count(db),0);
  } finally {await db.close();}
});
test("returned item is held for inspection, not automatically re-added to sellable stock",async()=>{
  const db=await fixture();
  try {
    await db.query("update public.orders set status='confirmed' where id=$1",[orderId]);
    await db.query("update public.orders set status='delivered' where id=$1",[orderId]);
    await db.query("update public.orders set status='returned' where id=$1",[orderId]);
    assert.equal(await stock(db),7);
    const r=await db.query<{released_at:string|null}>("select released_at from public.order_inventory_reservations");
    assert.equal(r.rows[0].released_at,null);
  } finally {await db.close();}
});
