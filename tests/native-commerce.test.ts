import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  nativeQuery,
  type D1Database,
  type D1Statement,
  type Value,
} from "../src/lib/native/d1";
import {
  checkoutQuote,
  placeOrder,
  searchProducts,
  modelCategoryTotals,
  consumeRateLimit,
} from "../src/lib/native/commerce";
function fixture() {
  const sql = new DatabaseSync(":memory:");
  sql.exec("PRAGMA foreign_keys=ON");
  for (const f of ["0001_schema.sql", "0002_runtime.sql", "0005_abandoned_carts.sql"])
    sql.exec(readFileSync("cloudflare-native/" + f, "utf8"));
  const makeStatement = (query: string, args: Value[] = []): D1Statement => {
    const run = () => {
      const statement = sql.prepare(query);
      const columns = statement.columns();
      if (columns.length)
        return {
          success: true,
          results: statement.all(...(args as any)) as any[],
          meta: { changes: 0 },
        };
      const r = statement.run(...(args as any));
      return {
        success: true,
        results: [],
        meta: { changes: Number(r.changes) },
      };
    };
    return {
      bind: (...v) => makeStatement(query, v),
      all: async () => run() as any,
      first: async () => run().results[0] ?? null,
      run: async () => run(),
    };
  };
  const db: D1Database = {
    prepare: makeStatement,
    batch: async (ss) => {
      sql.exec("BEGIN IMMEDIATE");
      try {
        const values = [];
        for (const s of ss) values.push(await s.all());
        sql.exec("COMMIT");
        return values as any;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  };
  sql.exec(`INSERT INTO categories(slug,name) VALUES('filters','{"ar":"فلاتر","en":"Filters"}');
 INSERT INTO manufacturers(name) VALUES('WIX');
 INSERT INTO vehicle_brands(slug,name) VALUES('opel','Opel');
 INSERT INTO vehicle_models(id,brand,slug,name) VALUES('opel-astra-j','opel','astra-j','{"ar":"أسترا J","en":"Astra J"}');
 INSERT INTO products(id,sku,slug,name,description,manufacturer,category,family,type,price,"partNumber",demo,orderable,status,specs,cost)
 VALUES('p1','SKU1','filter','{"ar":"فلتر هواء 1.4","en":"Air filter"}','{}','WIX','filters','filter','aftermarket',70000,'WA9653',0,1,'published','{"car_years:opel-astra-j":"2016,2017"}',40000),
 ('p2','SKU2','filter-other','{"ar":"فلتر زيت","en":"Oil filter"}','{}','WIX','filters','filter','aftermarket',30000,'Z-2',0,1,'published','{"car_years:opel-astra-j":""}',20000);
 INSERT INTO product_inventory(product_id,quantity) VALUES('p1',3);
 INSERT INTO shipping_areas(id,governorate,name,enabled,amount,starts_at) VALUES('eg-cairo-standard','Cairo','Cairo',1,9000,'2020-01-01T00:00:00.000Z');
 INSERT INTO coupons(code,kind,amount,starts_at,ends_at,max_redemptions,per_customer_limit) VALUES('FIRST5','percentage',5,'2020-01-01T00:00:00.000Z','2030-01-01T00:00:00.000Z',100,1);
 INSERT INTO product_images(id,product_id,path,alt) VALUES('image1','p1','x.jpg','{"ar":"فلتر","en":"Filter"}');
 `);
  return { db, sql };
}
const args = {
  p_items: [{ id: "p1", qty: 1 }],
  p_customer: {
    name: "QA Test",
    phone: "01000000000",
    address: "Synthetic local test address",
    review_total: 75500,
  },
  p_area: "eg-cairo-standard",
  p_coupon: "FIRST5",
  p_user: null,
  p_vehicle: null,
  p_demo_allowed: false,
  p_key: "10000000-0000-4000-8000-000000000001",
};
test("native query: nested relation, JSON, filtering and fail closed", async () => {
  const { db, sql } = fixture();
  try {
    const r = await nativeQuery(db, "product_images")
      .select("id,products!inner(status,demo,name)")
      .eq("id", "image1")
      .eq("products.status", "published")
      .eq("products.demo", false)
      .maybeSingle();
    assert.equal(r.error, null);
    assert.equal(r.data.products.demo, false);
    assert.equal(r.data.products.name.en, "Air filter");
    const bad = await nativeQuery(db, "products").update({ price: 1 });
    assert.ok(bad.error);
    const all = await nativeQuery(db, "products")
      .select("id,price", { count: "exact" })
      .in("id", ["p1", "p2"])
      .order("price")
      .range(0, 0);
    assert.equal(all.count, 2);
    assert.deepEqual(all.data, [{ id: "p2", price: 30000 }]);
    const upd = await nativeQuery(db, "products")
      .update({ price: 71000 })
      .eq("id", "p1")
      .select("id,price")
      .single();
    assert.equal(upd.error, null);
    assert.equal(upd.data.price, 71000);
  } finally {
    sql.close();
  }
});
test("native filter matching years, all years and exact SKU", async () => {
  const { db, sql } = fixture();
  try {
    let r = await searchProducts(db, {
      p_make: "opel",
      p_model: "astra-j",
      p_year: 2016,
    });
    assert.equal(r.total, 2);
    assert.ok(!("cost" in r.products[0]));
    r = await searchProducts(db, {
      p_make: "opel",
      p_model: "astra-j",
      p_year: 2015,
    });
    assert.deepEqual(
      r.products.map((x) => x.id),
      ["p2"],
    );
    r = await searchProducts(db, { p_query: "WA-9653" });
    assert.equal(r.total, 1);
    const counts = await modelCategoryTotals(db, {
      p_make: "opel",
      p_model: "astra-j",
    });
    assert.deepEqual(counts, { modelTotal: 2, categoryTotals: { filters: 2 }, modelPrices: undefined, categoryPrices: {} });
    sql.exec(`UPDATE products SET specs=json_set(specs,'$.stock_status','in_stock','$.stock_quantity','2'), sale=60025 WHERE id='p1'; UPDATE products SET specs=json_set(specs,'$.stock_status','in_stock','$.stock_quantity','0') WHERE id='p2';`);
    const priced = await modelCategoryTotals(db, { p_make: "opel", p_model: "astra-j" });
    assert.deepEqual(priced.modelPrices, { count: 1, min: 60025, max: 60025 });
    assert.deepEqual(priced.categoryPrices, { filters: { count: 1, min: 60025, max: 60025 } });
  } finally {
    sql.close();
  }
});
test("native checkout quote/order: totals, idempotency, coupon and counted stock", async () => {
  const { db, sql } = fixture();
  try {
    const quote = await checkoutQuote(db, args);
    assert.equal(quote.subtotal, 70000);
    assert.equal(quote.discount, 3500);
    assert.equal(quote.shipping, 9000);
    assert.equal(quote.total, 75500);
    const order = await placeOrder(db, {...args,p_activity_source:"organic"});
    const repeat = await placeOrder(db, {...args,p_activity_source:"direct"});
    assert.equal(sql.prepare("SELECT json_extract(customer,'$.activity_source') source FROM orders").get()?.source,"organic");
    assert.deepEqual(repeat, order);
    assert.equal(sql.prepare("select count(*) n from orders").get()?.n, 1);
    assert.equal(sql.prepare("select redemptions n from coupons").get()?.n, 1);
    await assert.rejects(checkoutQuote(db, args), /Invalid or expired coupon/);
    await assert.rejects(
      placeOrder(db, {
        ...args,
        p_customer: { ...args.p_customer, review_total: 1 },
      }),
      /Idempotency key reused/,
    );
    let row = sql.prepare("select id from orders").get()!;
    sql
      .prepare("update orders set status='confirmed' where id=?")
      .run(row.id as string);
    assert.equal(
      sql.prepare("select quantity n from product_inventory").get()?.n,
      2,
    );
    sql
      .prepare("update orders set status='cancelled' where id=?")
      .run(row.id as string);
    assert.equal(
      sql.prepare("select quantity n from product_inventory").get()?.n,
      3,
    );
    assert.equal(
      sql.prepare("select count(*) n from native_tx_guard").get()?.n,
      0,
    );
  } finally {
    sql.close();
  }
});
test("native rate limit atomically increments", async () => {
  const { db, sql } = fixture();
  try {
    assert.equal(await consumeRateLimit(db, { p_key: "q", p_limit: 2 }), true);
    assert.equal(await consumeRateLimit(db, { p_key: "q", p_limit: 2 }), true);
    assert.equal(await consumeRateLimit(db, { p_key: "q", p_limit: 2 }), false);
  } finally {
    sql.close();
  }
});
import { nativeAuth } from "../src/lib/native/auth";
import {
  nativeStorage,
  validateNativeMediaToken,
  type StorageEnvironment,
  type NativeR2Bucket,
} from "../src/lib/native/storage";
import {
  adminCommit,
  adminInventory,
  recordPayment,
  verifyTransfer,
} from "../src/lib/native/operations";
import { hash as bcrypt } from "bcryptjs";
test("native auth creates immediate customer sessions without email confirmation or password overwrite", async () => {
  const { db, sql } = fixture();
  try {
    const hash = await bcrypt("Existing-password1", 4);
    sql
      .prepare(
        "insert into auth_users(id,email,password_hash,email_confirmed_at,created_at) values(?,?,?,?,?)",
      )
      .run(
        "existing",
        "existing@example.invalid",
        hash,
        "2020-01-01T00:00:00.000Z",
        "2020-01-01T00:00:00.000Z",
      );
    let raw = "";
    const jar = {
      get: () => (raw ? { value: raw } : undefined),
      set: (_name: string, v: string) => {
        raw = v;
      },
      delete: () => {
        raw = "";
      },
    };
    const auth = nativeAuth({ DB: db }, jar);
    assert.ok(
      (
        await auth.signInWithPassword({
          email: "existing@example.invalid",
          password: "wrongPass1",
        })
      ).error,
    );
    assert.equal(
      (
        await auth.signInWithPassword({
          email: "existing@example.invalid",
          password: "Existing-password1",
        })
      ).error,
      null,
    );
    assert.equal((await auth.getUser()).data.user?.id, "existing");
    assert.notEqual(
      sql.prepare("select token_hash from auth_sessions").get()?.token_hash,
      raw,
    );
    await auth.signOut();
    assert.equal((await auth.getUser()).data.user, null);
    let emails = 0;
    const signup = nativeAuth(
      {
        DB: db,
        EMAIL: {
          send: async () => {
            emails++;
          },
        },
      },
      jar,
    );
    const fresh = await signup.signUp({
      email: "new@example.invalid",
      password: "First-password1",
    });
    assert.equal(fresh.error, null);
    assert.ok(fresh.data.session);
    const user = (await signup.getUser()).data.user;
    assert.ok(user?.id);
    assert.equal(user?.email_confirmed_at, null);
    assert.equal(emails, 0);
    assert.equal(
      sql.prepare("SELECT count(*) n FROM native_auth_verifications").get()?.n,
      0,
    );
    assert.equal(
      sql.prepare("SELECT count(*) n FROM admins WHERE user_id=?").get(user!.id)
        ?.n,
      0,
    );
    // A repeated registration must never change an existing user's password.
    assert.ok(
      (
        await signup.signUp({
          email: "NEW@example.invalid",
          password: "Second-password1",
        })
      ).error,
    );
    await signup.signOut();
    assert.equal((await signup.getUser()).data.user, null);
    assert.ok(
      (
        await signup.signInWithPassword({
          email: "new@example.invalid",
          password: "Second-password1",
        })
      ).error,
    );
    assert.equal(
      (
        await signup.signInWithPassword({
          email: "new@example.invalid",
          password: "First-password1",
        })
      ).error,
      null,
    );
    assert.equal((await signup.getUser()).data.user?.id, user!.id);
    assert.equal((await signup.getUser()).data.user?.email_confirmed_at, null);
    assert.ok(
      (await signup.verifyOtp({ token_hash: "a".repeat(64), type: "signup" }))
        .error,
    );
    // Previously issued confirmation links may verify the same password, but
    // must not replace the password of an immediately usable account.
    const { createHash } = await import("node:crypto");
    const stale = "b".repeat(64);
    const staleHash = createHash("sha256").update(stale).digest("hex");
    sql
      .prepare(
        "INSERT INTO native_auth_verifications(token_hash,user_id,pending_password_hash,expires_at) VALUES(?,?,?,?)",
      )
      .run(
        staleHash,
        user!.id,
        await bcrypt("Second-password1", 4),
        "2099-01-01T00:00:00.000Z",
      );
    assert.ok(
      (await signup.verifyOtp({ token_hash: stale, type: "signup" })).error,
    );
    assert.equal((await signup.getUser()).data.user?.email_confirmed_at, null);
    await signup.signOut();
    assert.equal(
      (
        await signup.signInWithPassword({
          email: "new@example.invalid",
          password: "First-password1",
        })
      ).error,
      null,
    );
  } finally {
    sql.close();
  }
});
test("native storage keeps catalog/private namespaces and signs expiring URLs", async () => {
  function bucket(): NativeR2Bucket {
    let map = new Map<
      string,
      {
        size: number;
        httpMetadata: { contentType: string };
        arrayBuffer: () => Promise<ArrayBuffer>;
      }
    >();
    return {
      get: async (k) => map.get(k) || null,
      head: async (k) => map.get(k) || null,
      put: async (k, v, opt) => {
        if (opt?.onlyIf && map.has(k)) return null;
        const bytes =
          v instanceof Blob
            ? await v.arrayBuffer()
            : v instanceof ArrayBuffer
              ? v
              : new Uint8Array(v.buffer, v.byteOffset, v.byteLength).slice()
                  .buffer;
        const o = {
          size: bytes.byteLength,
          httpMetadata: { contentType: opt?.httpMetadata?.contentType || "x" },
          arrayBuffer: async () => bytes,
        };
        map.set(k, o);
        return o;
      },
      delete: async (k) => {
        for (const key of Array.isArray(k) ? k : [k]) map.delete(key);
      },
    };
  }
  const env: StorageEnvironment = {
      CATALOG: bucket(),
      PRIVATE: bucket(),
      MEDIA_SIGNING_SECRET: "a".repeat(64),
    },
    storage = nativeStorage(env),
    file = new Uint8Array([1, 2, 3]);
  const p = "1234.jpg";
  assert.equal(
    (await storage.from("inquiry-images").upload(p, file)).error,
    null,
  );
  assert.ok((await storage.from("catalog-images").download(p)).error);
  const signed = await storage.from("inquiry-images").createSignedUrl(p, 60);
  const token = new URL(
    signed.data!.signedUrl,
    "https://example.invalid",
  ).searchParams.get("t")!;
  assert.deepEqual(validateNativeMediaToken(env, token), {
    bucket: "inquiry-images",
    path: p,
  });
  assert.equal(validateNativeMediaToken(env, token + "x"), null);
  assert.ok(
    (await storage.from("catalog-images").upload("../abc.jpg", file)).error,
  );
  assert.equal(
    (await storage.from("inquiry-images").download(p)).data?.size,
    3,
  );
});
test("native admin stock safeguards, transfer verification and callback idempotency", async () => {
  const { db, sql } = fixture();
  try {
    sql
      .prepare(
        "insert into auth_users(id,email,password_hash,email_confirmed_at,created_at) values(?,?,?,?,?)",
      )
      .run(
        "admin",
        "admin@example.invalid",
        "not-used",
        "2020-01-01T00:00:00.000Z",
        "2020-01-01T00:00:00.000Z",
      );
    sql.exec("insert into admins(user_id,enabled) values('admin',1)");
    await placeOrder(db, {
      ...args,
      p_coupon: null,
      p_customer: { ...args.p_customer, review_total: 79000 },
    });
    const order = sql.prepare("select id,total from orders").get()!;
    await assert.rejects(
      adminInventory(db, {
        p_actor: "admin",
        p_product: "p1",
        p_quantity: 5,
        p_threshold: 5,
        p_expected_quantity: 1,
        p_expected_threshold: 5,
      }),
      /Inventory changed/,
    );
    await adminCommit(db, {
      p_actor: "admin",
      p_action: "admin-order",
      p_payload: { id: order.id, status: "confirmed" },
    });
    assert.equal(
      sql.prepare("select quantity from product_inventory").get()?.quantity,
      2,
    );
    await assert.rejects(
      adminInventory(db, {
        p_actor: "admin",
        p_product: "p1",
        p_quantity: null,
        p_threshold: 5,
        p_expected_quantity: 2,
        p_expected_threshold: 5,
      }),
      /active reservations/,
    );
    assert.equal(
      await recordPayment(db, {
        p_provider: "easykash",
        p_event: "evt-1",
        p_order: order.id,
        p_amount: 79000,
        p_status: "paid",
        p_reference: "r1",
      }),
      true,
    );
    assert.equal(
      await recordPayment(db, {
        p_provider: "easykash",
        p_event: "evt-1",
        p_order: order.id,
        p_amount: 79000,
        p_status: "paid",
        p_reference: "r1",
      }),
      false,
    );
    await assert.rejects(
      recordPayment(db, {
        p_provider: "easykash",
        p_event: "evt-2",
        p_order: order.id,
        p_amount: 1,
        p_status: "paid",
      }),
      /Payment amount mismatch/,
    );
    assert.equal(
      sql.prepare("select payment_status from orders").get()?.payment_status,
      "paid",
    );
  } finally {
    sql.close();
  }
});

import {
  nativeOnlineCheckout,
  nativeManualCheckout,
} from "../src/lib/native/payment";
test("native online retries reuse a stored hosted url and never send another payment request", async () => {
  const { db, sql } = fixture();
  const oldFetch = globalThis.fetch,
    oldKey = process.env.EASYKASH_API_KEY;
  try {
    await placeOrder(db, args);
    const order = sql.prepare("select * from orders").get()!;
    const p = {
      amount: 755,
      customerName: "QA test",
      customerPhone: "01000000000",
      customerReference: "123456789123",
      locale: "ar" as const,
      publicToken: String(order.public_token),
      siteUrl: "https://example.invalid",
    };
    process.env.EASYKASH_API_KEY = "mock-only";
    let calls = 0;
    globalThis.fetch = async () => {
      calls++;
      return Response.json({
        redirectUrl: "https://easykash.net//DirectPayV1/mock-123",
      });
    };
    const link = await nativeOnlineCheckout(
      db,
      order,
      "card",
      p.customerReference,
      p,
    );
    assert.equal(link, "https://easykash.net/DirectPayV1/mock-123");
    assert.equal(
      await nativeOnlineCheckout(db, order, "card", p.customerReference, p),
      link,
    );
    assert.equal(calls, 1);
    assert.equal(
      sql.prepare("select payment_status from orders").get()?.payment_status,
      "pending",
    );
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.EASYKASH_API_KEY;
    else process.env.EASYKASH_API_KEY = oldKey;
    sql.close();
  }
});
test("native online uncertain gateway response cannot create duplicate references", async () => {
  const { db, sql } = fixture();
  const oldFetch = globalThis.fetch,
    oldKey = process.env.EASYKASH_API_KEY;
  try {
    await placeOrder(db, args);
    const order = sql.prepare("select * from orders").get()!;
    const p = {
      amount: 755,
      customerName: "QA",
      customerPhone: "01000000000",
      customerReference: "123456789124",
      locale: "ar" as const,
      publicToken: String(order.public_token),
      siteUrl: "https://example.invalid",
    };
    process.env.EASYKASH_API_KEY = "mock-only";
    let calls = 0;
    globalThis.fetch = async () => {
      calls++;
      return Response.json({
        error: "Error the 'customerReference' is already used!",
      });
    };
    await assert.rejects(
      nativeOnlineCheckout(db, order, "card", p.customerReference, p),
      /Payment session already exists/,
    );
    await assert.rejects(
      nativeOnlineCheckout(db, order, "card", p.customerReference, p),
      /Payment session already exists/,
    );
    assert.equal(calls, 1);
    assert.equal(
      sql.prepare("select state from native_payment_sessions").get()?.state,
      "unknown",
    );
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.EASYKASH_API_KEY;
    else process.env.EASYKASH_API_KEY = oldKey;
    sql.close();
  }
});
test("native manual checkout stores a proof once and preserves pending payment", async () => {
  const { db, sql } = fixture();
  try {
    await placeOrder(db, args);
    const order = sql.prepare("select * from orders").get()!;
    sql
      .prepare(
        "insert into pending_uploads(token,path,created_at) values(?,?,?)",
      )
      .run("test-upload", "private.jpg", new Date().toISOString());
    await nativeManualCheckout(db, order, "instapay", "test-upload");
    await nativeManualCheckout(db, order, "instapay", "test-upload");
    assert.equal(
      sql.prepare("select count(*) n from manual_transfers").get()?.n,
      1,
    );
    assert.equal(
      sql.prepare("select claimed from pending_uploads").get()?.claimed,
      1,
    );
    assert.equal(
      sql.prepare("select payment_status from orders").get()?.payment_status,
      "pending",
    );
  } finally {
    sql.close();
  }
});

test("EasyKash normalizes only the legitimate hosted path and rejects unsafe redirects", async () => {
  const { startEasyKashPayment } = await import("../src/lib/easykash");
  const oldFetch = globalThis.fetch;
  const oldKey = process.env.EASYKASH_API_KEY;
  const p = {
    amount: 1250,
    customerName: "QA",
    customerPhone: "01000000000",
    customerReference: "123456789125",
    locale: "ar" as const,
    publicToken: "qa",
    siteUrl: "https://example.invalid",
  };
  try {
    process.env.EASYKASH_API_KEY = "mock-only";
    for (const [raw, expected] of [
      [
        "https://easykash.net//DirectPayV1/mock-123",
        "https://easykash.net/DirectPayV1/mock-123",
      ],
      [
        "https://www.easykash.net/DirectPayV1/mock-123",
        "https://www.easykash.net/DirectPayV1/mock-123",
      ],
    ]) {
      globalThis.fetch = async () => Response.json({ redirectUrl: raw });
      assert.equal(await startEasyKashPayment(p), expected);
    }
    for (const raw of [
      "https://evil.example//DirectPayV1/mock-123",
      "https://easykash.net.evil.example/DirectPayV1/mock-123",
      "http://easykash.net/DirectPayV1/mock-123",
      "https://easykash.net:8443/DirectPayV1/mock-123",
      "https://user@easykash.net/DirectPayV1/mock-123",
      "https://easykash.net//login",
      "https://easykash.net/DirectPayV1/mock-123/extra",
    ]) {
      globalThis.fetch = async () => Response.json({ redirectUrl: raw });
      await assert.rejects(() => startEasyKashPayment(p), /non-payment page/);
    }
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.EASYKASH_API_KEY;
    else process.env.EASYKASH_API_KEY = oldKey;
  }
});

test("MOPC order email: atomic outbox, consent-independent optional email, no duplicate sends", async () => {
  const { sendOrderNotifications } = await import("../src/lib/native/order-email");
  const { db, sql } = fixture();
  try {
    const mailArgs = {...args, p_order_email_enabled:true, p_order_email_admin:"owner@example.test",p_order_email_locale:"en",p_order_email_method:"card",p_customer:{...args.p_customer,email:"customer@example.test",name:"<Test & Guest>"}};
    const order = await placeOrder(db,mailArgs);
    assert.deepEqual(await placeOrder(db,mailArgs),order);
    const id=String(sql.prepare("SELECT id FROM orders").get()?.id);
    assert.equal(sql.prepare("SELECT COUNT(*) n FROM notification_outbox").get()?.n,2);
    const sent:any[]=[];
    const env={DB:db,ORDER_EMAIL_ENABLED:"true",AUTH_EMAIL_FROM:"noreply@auth.mopc.store",EMAIL:{send:async(m:any)=>{sent.push(m);return {messageId:"fixture"}}}};
    await Promise.all([sendOrderNotifications(env,id),sendOrderNotifications(env,id)]);
    await sendOrderNotifications(env,id);
    assert.equal(sent.length,2);
    const c=sent.find(m=>m.to==="customer@example.test"), a=sent.find(m=>m.to==="owner@example.test");
    assert.ok(c.html.includes("Noto Kufi Arabic") && c.html.includes("755.00 EGP"));
    assert.ok(c.html.includes("&lt;Test &amp; Guest&gt;") && !c.html.includes("<Test & Guest>"));
    assert.ok(c.text.includes("Payment not confirmed") && c.text.includes("Bank card / EasyKash"));
    assert.ok(c.text.includes("/en/order/confirmation/"+order.token));
    assert.ok(a.text.includes("/admin?module=orders&id="+id) && !a.text.includes(order.token));
    assert.equal(sql.prepare("SELECT COUNT(*) n FROM notification_outbox WHERE status='sent'").get()?.n,2);
  } finally {sql.close()}
});
test("MOPC order email: no customer address keeps admin notification; failure leaves checkout saved", async () => {
  const { sendOrderNotifications } = await import("../src/lib/native/order-email");
  const { db, sql }=fixture();
  try{
    const order=await placeOrder(db,{...args,p_order_email_enabled:true,p_order_email_admin:"owner@example.test",p_order_email_locale:"ar",p_order_email_method:"cod"});
    const id=String(sql.prepare("SELECT id FROM orders").get()?.id);
    assert.equal(sql.prepare("SELECT COUNT(*) n FROM notification_outbox").get()?.n,1);
    await sendOrderNotifications({DB:db,ORDER_EMAIL_ENABLED:"false",AUTH_EMAIL_FROM:"noreply@auth.mopc.store",EMAIL:{send:async()=>{throw Error("must not send")}}},id);
    assert.equal(sql.prepare("SELECT status FROM notification_outbox").get()?.status,"pending");
    await sendOrderNotifications({DB:db,ORDER_EMAIL_ENABLED:"true",AUTH_EMAIL_FROM:"noreply@auth.mopc.store",EMAIL:{send:async()=>{throw Error("test provider failure")}}},id);
    assert.equal(sql.prepare("SELECT status FROM notification_outbox").get()?.status,"failed");
    assert.deepEqual(await placeOrder(db,{...args,p_order_email_enabled:true,p_order_email_admin:"owner@example.test",p_order_email_locale:"ar",p_order_email_method:"cod"}),order);
    assert.equal(sql.prepare("SELECT COUNT(*) n FROM orders").get()?.n,1);
  } finally{sql.close()}
});


test("abandoned carts: after two hours opt-in only, real single-use coupon, restore, checkout and unsubscribe", async()=>{
  const {saveRecoveryCart,processAbandonedCarts,restoreCart,unsubscribeCart,listAbandonedCarts}=await import("../src/lib/native/abandoned-carts");
  const {db,sql}=fixture();
  const now=Date.now(), input={id:"11000000-0000-4000-8000-000000000001",items:[{id:"p1",qty:1}],locale:"ar" as const,email:"customer@example.com",optIn:true,allowAnonymous:false};
  await saveRecoveryCart(db,input,now-2*3600000-1000);
  await saveRecoveryCart(db,{...input,id:"2",email:"no@example.com",optIn:false,allowAnonymous:true},now-3*3600000);
  await saveRecoveryCart(db,{...input,id:"3",email:"later@example.com"},now-1000);
  let count=0;
  const fake=async(_url:unknown,init?:RequestInit)=>{
    count++;
    const b=JSON.parse(String(init?.body));
    assert.equal(b.to[0],input.email);
    assert.match(b.html,/24 ساعة/);
    assert.ok(b.headers["List-Unsubscribe"]);
    return Response.json({id:"provider-1"});
  };
  const env={DB:db,RESEND_API_KEY:"test-key",CART_EMAIL_FROM:"MOPC <offers@example.com>"};
  assert.equal((await processAbandonedCarts({DB:db},now,fake as typeof fetch)).configured,false);
  assert.equal(count,0);
  assert.deepEqual(await processAbandonedCarts(env,now,fake as typeof fetch),{configured:true,sent:1,failed:0});
  await processAbandonedCarts(env,now,fake as typeof fetch);
  assert.equal(count,1);
  const row=sql.prepare("SELECT * FROM abandoned_carts WHERE id=?").get(input.id) as any;
  assert.equal(row.status,"sent");
  assert.match(row.code,/^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(row.subtotal,70000);
  assert.equal(row.expires_at,new Date(now+24*3600000).toISOString());
  assert.ok((await restoreCart(db,row.recovery_token,now))?.code===row.code);
  assert.equal(await restoreCart(db,row.recovery_token,now+25*3600000),null);
  const coupon=sql.prepare("SELECT * FROM coupons WHERE code=?").get(row.code) as any;
  assert.equal(coupon.amount,5);assert.equal(coupon.max_redemptions,1);
  const a={...args,p_coupon:row.code,p_customer:{...args.p_customer,email:input.email},p_recovery_cart_id:input.id};
  assert.equal((await checkoutQuote(db,a)).discount,3500);
  await assert.rejects(()=>checkoutQuote(db,{...a,p_customer:{...a.p_customer,email:"other@example.com"}}),/Invalid or expired coupon/);
  sql.prepare("UPDATE coupons SET starts_at=?,ends_at=? WHERE code=?").run(new Date(now-3600000).toISOString(),new Date(now-1).toISOString(),row.code);
  await assert.rejects(()=>checkoutQuote(db,a),/Invalid or expired coupon/);
  sql.prepare("UPDATE coupons SET ends_at=? WHERE code=?").run(row.expires_at,row.code);
  await placeOrder(db,a);
  assert.equal((sql.prepare("SELECT status FROM abandoned_carts WHERE id=?").get(input.id) as any).status,"recovered");
  assert.equal((await listAbandonedCarts(db,now)).summary.recovered,1);
  await assert.rejects(()=>checkoutQuote(db,a),/Invalid or expired coupon/);
  assert.equal(await unsubscribeCart(db,row.unsubscribe_token,now),true);
  await saveRecoveryCart(db,{...input,id:"4"},now-3*3600000);
  await processAbandonedCarts(env,now,fake as typeof fetch);
  assert.equal(count,1);
});
