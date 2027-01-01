import { markCartRecovered } from "./abandoned-carts";
import { orderMailStatements } from "./order-email";
import { activitySourceInput } from "../store-activity";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  nativeQuery,
  type D1Database,
  type D1Statement,
  type Row,
  type Value,
} from "./d1";
const now = () => new Date().toISOString();
const q = (db: D1Database, sql: string, ...args: Value[]) =>
  db.prepare(sql).bind(...args);
async function all(db: D1Database, sql: string, ...args: Value[]) {
  return (await q(db, sql, ...args).all()).results;
}
async function first(db: D1Database, sql: string, ...args: Value[]) {
  return q(db, sql, ...args).first();
}
async function query(db: D1Database, table: string, fields = "*") {
  const r = await nativeQuery(db, table).select(fields).limit(1000);
  if (r.error) throw r.error;
  return r.data as Row[];
}
const safe = (n: any) => (n == null ? null : String(n));
const parsed = (v: any) => (typeof v === "string" ? JSON.parse(v) : v);
function normalized(value: string) {
  return value
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[éèêë]/g, "e")
    .replace(/[áàäâ]/g, "a")
    .replace(/[öóô]/g, "o")
    .replace(/[üúû]/g, "u")
    .replace(/[^0-9a-zء-ي٠-٩]/g, "");
}
function product(row: Row) {
  const r = { ...row };
  for (const k of [
    "name",
    "description",
    "specs",
    "partNumbers",
    "synonyms",
    "seo",
    "policy_refs",
    "editorial",
    "warranty",
  ])
    if (r[k] != null && typeof r[k] === "string") r[k] = JSON.parse(r[k]);
  for (const k of ["demo", "orderable"]) r[k] = Boolean(r[k]);
  delete r.cost;
  return r;
}
function searchFilter(args: Row): { where: string; params: Value[] } {
  const where = ["p.status='published'"],
    params: Value[] = [];
  function add(sql: string, ...p: Value[]) {
    where.push(sql);
    params.push(...p);
  }
  if (args.p_category)
    add(
      "p.category IN (WITH RECURSIVE cat(slug) AS (SELECT slug FROM categories WHERE slug=? UNION SELECT c.slug FROM categories c JOIN cat ON c.parent_slug=cat.slug) SELECT slug FROM cat)",
      String(args.p_category),
    );
  if (args.p_manufacturer) add("p.manufacturer=?", String(args.p_manufacturer));
  if (args.p_type) add("p.type=?", String(args.p_type));
  if (args.p_min != null)
    add("coalesce(p.sale,p.price)>=?", Number(args.p_min));
  if (args.p_max != null)
    add("coalesce(p.sale,p.price)<=?", Number(args.p_max));
  if (args.p_offers) add("p.sale IS NOT NULL");
  if (args.p_vehicle)
    add(
      "EXISTS(SELECT 1 FROM product_fitments f WHERE f.product_id=p.id AND f.vehicle_config_id=?)",
      String(args.p_vehicle),
    );
  const make = safe(args.p_make),
    model = safe(args.p_model),
    year = args.p_year == null ? null : Number(args.p_year);
  if (make || model || year != null)
    add(
      `(
 EXISTS(SELECT 1 FROM vehicle_models m JOIN json_each(p.specs) spec ON spec.key='car_years:'||m.id
    WHERE (? IS NULL OR m.brand=?) AND (? IS NULL OR m.slug=?)
    AND (? IS NULL OR trim(coalesce(spec.value,''))='' OR instr(','||spec.value||',',','||CAST(CAST(? AS INTEGER) AS TEXT)||',')>0))
 OR EXISTS(SELECT 1 FROM product_fitments f JOIN vehicle_configs c ON c.id=f.vehicle_config_id JOIN vehicle_models m ON m.id=c.model_id
 WHERE f.product_id=p.id AND (? IS NULL OR m.brand=?) AND (? IS NULL OR m.slug=?) AND (? IS NULL OR c.year=?)))`,
      make,
      make,
      model,
      model,
      year,
      year,
      make,
      make,
      model,
      model,
      year,
      year,
    );
  return { where: where.join(" AND "), params };
}
export async function searchProducts(db: D1Database, args: Row) {
  const { where, params } = searchFilter(args),
    size = Math.min(48, Math.max(1, Number(args.p_size) || 12)),
    page = Math.min(10000, Math.max(1, Number(args.p_page) || 1));
  const qry = String(args.p_query || "").slice(0, 100),
    norm = normalized(qry);
  const sort = String(args.p_sort || ""),
    order =
      sort === "price-asc"
        ? "coalesce(p.sale,p.price) ASC,p.id"
        : sort === "price-desc"
          ? "coalesce(p.sale,p.price) DESC,p.id"
          : sort === "newest"
            ? "p.created_at DESC,p.id"
            : "p.id";
  if (!norm) {
    const [c, rows] = await Promise.all([
      first(db, "SELECT count(*) n FROM products p WHERE " + where, ...params),
      all(
        db,
        "SELECT p.* FROM products p WHERE " +
          where +
          " ORDER BY " +
          order +
          " LIMIT ? OFFSET ?",
        ...params,
        size,
        (page - 1) * size,
      ),
    ]);
    return { total: Number(c?.n || 0), products: rows.map(product) };
  }
  const source = await all(
    db,
    "SELECT p.* FROM products p WHERE " + where + " ORDER BY " + order,
    ...params,
  );
  const match = source
    .map(product)
    .filter((p) =>
      normalized(
        [
          JSON.stringify(p.name),
          p.partNumber,
          JSON.stringify(p.partNumbers),
          JSON.stringify(p.synonyms),
          p.sku,
        ].join(" "),
      ).includes(norm),
    );
  const exact = (p: Row) =>
    [p.partNumber, ...(Array.isArray(p.partNumbers) ? p.partNumbers : [])].some(
      (x) => normalized(String(x)) === norm,
    );
  match.sort((a, b) => Number(exact(b)) - Number(exact(a)));
  return {
    total: match.length,
    products: match.slice((page - 1) * size, page * size),
  };
}
export async function modelCategoryTotals(db: D1Database, args: Row) {
  const f = searchFilter({ p_make: args.p_make, p_model: args.p_model });
  // Price summaries describe only real, orderable, explicitly in-stock items.
  // The same recorded vehicle filter is used for navigation and prices.
  const stock = "p.demo=0 AND p.orderable=1 AND coalesce(p.sale,p.price)>0 AND (NOT EXISTS(SELECT 1 FROM product_inventory inv WHERE inv.product_id=p.id AND inv.quantity IS NOT NULL AND inv.quantity<=0)) AND json_extract(p.specs,'$.stock_status')='in_stock' AND (coalesce(json_extract(p.specs,'$.stock_quantity'),'')='' OR (CAST(json_extract(p.specs,'$.stock_quantity') AS TEXT) NOT GLOB '*[^0-9]*' AND CAST(json_extract(p.specs,'$.stock_quantity') AS INTEGER)>0))";
  const rows = await all(
    db,
    "SELECT p.category,count(*) n," +
      "SUM(CASE WHEN " + stock + " THEN 1 ELSE 0 END) stocked," +
      "MIN(CASE WHEN " + stock + " THEN coalesce(p.sale,p.price) END) low," +
      "MAX(CASE WHEN " + stock + " THEN coalesce(p.sale,p.price) END) high FROM products p WHERE " +
      f.where +
      " GROUP BY p.category",
    ...f.params,
  );
  const cats = await query(db, "categories", "slug,parent_slug"),
    parents = new Map(cats.map((x) => [x.slug, x.parent_slug]));
  const categoryTotals: Record<string, number> = {};
  const categoryPrices: Record<string, { count: number; min: number; max: number }> = {};
  let modelPrices: { count: number; min: number; max: number } | undefined;
  const merge = (old: typeof modelPrices, value: NonNullable<typeof modelPrices>) =>
    old ? { count: old.count + value.count, min: Math.min(old.min, value.min), max: Math.max(old.max, value.max) } : value;
  let modelTotal = 0;
  for (const row of rows) {
    const count = Number(row.n),
      seen = new Set<string>();
    modelTotal += count;
    const prices = Number(row.stocked) > 0
      ? { count: Number(row.stocked), min: Number(row.low), max: Number(row.high) }
      : undefined;
    if (prices) modelPrices = merge(modelPrices, prices);
    let c = row.category;
    while (c && !seen.has(c)) {
      seen.add(c);
      categoryTotals[c] = (categoryTotals[c] || 0) + count;
      if (prices) categoryPrices[c] = merge(categoryPrices[c], prices);
      c = parents.get(c);
    }
  }
  return { modelTotal, categoryTotals, modelPrices, categoryPrices };
}
type Item = { id: string; qty: number };
type Quote = {
  items: {
    id: string;
    name: any;
    quantity: number;
    unit_price: number;
    total: number;
  }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  area: { id: string; name: string; governorate: string };
  currency: "EGP";
};
type Calculated = {
  quote: Quote;
  area: Row;
  products: Row[];
  coupon: Row | null;
  threshold: string | null;
  demo: boolean;
  items: Item[];
  stamp: string;
};
async function calculate(db: D1Database, a: Row): Promise<Calculated> {
  const items = a.p_items as Item[],
    customer = a.p_customer as Row,
    stamp = now();
  if (
    !Array.isArray(items) ||
    items.length < 1 ||
    items.length > 40 ||
    new Set(items.map((i) => i.id)).size !== items.length ||
    items.some(
      (i) =>
        typeof i.id !== "string" ||
        !Number.isInteger(i.qty) ||
        i.qty < 1 ||
        i.qty > 99,
    )
  )
    throw Error("Invalid cart");
  if (!/^01[0125][0-9]{8}$/.test(String(customer?.phone || "")))
    throw Error("Invalid customer details");
  const area = await first(
    db,
    "SELECT * FROM shipping_areas WHERE id=? AND enabled=1 AND starts_at<=? AND (ends_at IS NULL OR ends_at>?)",
    String(a.p_area),
    stamp,
    stamp,
  );
  if (!area || area.amount == null)
    throw Error("Delivery area is not configured");
  const prod = await all(
    db,
    "SELECT * FROM products WHERE id IN (SELECT value FROM json_each(?)) AND status='published' AND orderable=1",
    JSON.stringify(items.map((i) => i.id)),
  );
  if (prod.length !== items.length) throw Error("Product unavailable");
  if (prod.some((p) => p.demo && !a.p_demo_allowed))
    throw Error("Demo checkout prohibited");
  const map = new Map(prod.map((p) => [p.id, p]));
  const priced = items.map((i) => {
    const p = map.get(i.id)!;
    const price = Number(p.sale ?? p.price);
    return {
      id: p.id,
      name: parsed(p.name),
      quantity: i.qty,
      unit_price: price,
      total: price * i.qty,
    };
  });
  const subtotal = priced.reduce((s, x) => s + x.total, 0);
  let discount = 0,
    coupon: Row | null = null;
  if (a.p_coupon) {
    coupon = await first(
      db,
      "SELECT * FROM coupons WHERE code=? AND starts_at<=? AND ends_at>? AND redemptions<max_redemptions",
      String(a.p_coupon).toUpperCase(),
      stamp,
      stamp,
    );
    if (!coupon) throw Error("Invalid or expired coupon");
    const recoveryCoupon=await first(db,"SELECT id FROM abandoned_carts WHERE code=?",coupon.code);
    coupon.recovery_coupon=!!recoveryCoupon;
    if (recoveryCoupon) {
      const recovery=await first(db,"SELECT id FROM abandoned_carts WHERE code=? AND status IN ('sending','sent') AND email=? COLLATE NOCASE AND expires_at>?",coupon.code,String(customer.email??"").trim(),stamp);
      if(!recovery)throw Error("Invalid or expired coupon");
    }
    const user = safe(a.p_user),
      phone = String(customer.phone);
    if (
      coupon.code === "FIRST5" &&
      (await first(
        db,
        "SELECT id FROM orders WHERE demo=0 AND ((? IS NOT NULL AND user_id=?) OR json_extract(customer,'$.phone')=?) LIMIT 1",
        user,
        user,
        phone,
      ))
    )
      throw Error("Invalid or expired coupon");
    if (coupon.per_customer_limit != null) {
      const row = await first(
        db,
        "SELECT count(*) n FROM coupon_redemptions r JOIN orders o ON o.id=r.order_id WHERE r.code=? AND ((? IS NOT NULL AND o.user_id=?) OR json_extract(o.customer,'$.phone')=?)",
        String(coupon.code),
        user,
        user,
        phone,
      );
      if (Number(row?.n) >= Number(coupon.per_customer_limit))
        throw Error("Invalid or expired coupon");
    }
    const eligible = priced.reduce(
      (s, p) =>
        s +
        (!coupon!.scope_category ||
        map.get(p.id)!.category === coupon!.scope_category
          ? p.total
          : 0),
      0,
    );
    if (!eligible) throw Error("Invalid or expired coupon");
    discount = Math.min(
      eligible,
      coupon.kind === "fixed"
        ? Number(coupon.amount)
        : Math.floor((eligible * Number(coupon.amount)) / 100),
    );
  }
  const shippingSetting = await first(
      db,
      "SELECT value FROM site_settings WHERE key='shipping'",
    ),
    threshold = shippingSetting?.value ?? null;
  let shipping = Number(area.amount);
  const free =
    threshold == null ? null : parsed(threshold)?.free_shipping_threshold;
  if (free != null && Number(free) >= 0 && subtotal - discount >= Number(free))
    shipping = 0;
  return {
    quote: {
      items: priced,
      subtotal,
      discount,
      shipping,
      total: subtotal - discount + shipping,
      area: { id: area.id, name: area.name, governorate: area.governorate },
      currency: "EGP",
    },
    area,
    products: prod,
    coupon,
    threshold,
    demo: prod.some((p) => Boolean(p.demo)),
    items,
    stamp,
  };
}
export async function checkoutQuote(db: D1Database, a: Row) {
  return (await calculate(db, a)).quote;
}
function canonical(v: any): any {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, canonical(v[k])]),
    );
  return v;
}
const hash = (v: any) =>
  createHash("sha256")
    .update(JSON.stringify(canonical(v)))
    .digest("hex");
export async function placeOrder(db: D1Database, a: Row) {
  const customer = a.p_customer as Row;
  if (
    !customer ||
    String(customer.name || "").trim().length < 2 ||
    String(customer.address || "").trim().length < 10
  )
    throw Error("Invalid customer details");
  const key = String(a.p_key),
    user = safe(a.p_user),
    vehicle = safe(a.p_vehicle),
    requestHash = hash({
      items: a.p_items,
      customer,
      area: a.p_area,
      coupon: a.p_coupon ?? null,
      vehicle,
      user,
    });
  const existing = await first(
    db,
    "SELECT public_token,request_hash FROM orders WHERE idempotency_key=?",
    key,
  );
  if (existing) {
    if (existing.request_hash !== requestHash)
      throw Error("Idempotency key reused with different request");
    return { token: existing.public_token };
  }
  const c = await calculate(db, a),
    quote = c.quote,
    id = randomUUID(),
    token = randomBytes(32).toString("hex"),
    stamp = c.stamp;
  if (
    customer.review_total !== undefined &&
    Number(customer.review_total) !== quote.total
  )
    throw Error("Order total changed. Review your order again.");
  const config = vehicle
    ? await first(db, "SELECT * FROM vehicle_configs WHERE id=?", vehicle)
    : null;
  if (vehicle && !config) throw Error("Invalid vehicle");
  const conditions: string[] = [],
    args: Value[] = [];
  const add = (sql: string, ...values: Value[]) => {
    conditions.push(sql);
    args.push(...values);
  };
  for (const p of c.products)
    add(
      "EXISTS(SELECT 1 FROM products WHERE id=? AND status='published' AND orderable=1 AND demo=? AND coalesce(sale,price)=? AND category=? AND coalesce(cost,-1)=? AND name=? AND sku=? AND manufacturer=?)",
      p.id,
      p.demo,
      Number(p.sale ?? p.price),
      p.category,
      p.cost ?? -1,
      p.name,
      p.sku,
      p.manufacturer,
    );
  add(
    "EXISTS(SELECT 1 FROM shipping_areas WHERE id=? AND enabled=1 AND amount=? AND starts_at<=? AND (ends_at IS NULL OR ends_at>?))",
    c.area.id,
    c.area.amount,
    stamp,
    stamp,
  );
  add(
    "(SELECT value FROM site_settings WHERE key='shipping') IS ?",
    c.threshold,
  );
  if (c.coupon) {
    const cp = c.coupon;
    add(
      "EXISTS(SELECT 1 FROM coupons WHERE code=? AND starts_at<=? AND ends_at>? AND redemptions=? AND redemptions<max_redemptions AND kind=? AND amount=? AND scope_category IS ? AND per_customer_limit IS ?)",
      cp.code,
      stamp,
      stamp,
      cp.redemptions,
      cp.kind,
      cp.amount,
      cp.scope_category ?? null,
      cp.per_customer_limit ?? null,
    );
    if(cp.recovery_coupon)
      add("EXISTS(SELECT 1 FROM abandoned_carts WHERE code=? AND status IN ('sending','sent') AND email=? COLLATE NOCASE AND expires_at>?)",cp.code,String(customer.email??"").trim(),stamp);
    else add("NOT EXISTS(SELECT 1 FROM abandoned_carts WHERE code=?)",cp.code);
    if (cp.code === "FIRST5")
      add(
        "NOT EXISTS(SELECT 1 FROM orders WHERE demo=0 AND ((? IS NOT NULL AND user_id=?) OR json_extract(customer,'$.phone')=?))",
        user,
        user,
        String(customer.phone),
      );
    if (cp.per_customer_limit != null)
      add(
        "(SELECT count(*) FROM coupon_redemptions r JOIN orders o ON o.id=r.order_id WHERE r.code=? AND ((? IS NOT NULL AND o.user_id=?) OR json_extract(o.customer,'$.phone')=?))<?",
        cp.code,
        user,
        user,
        String(customer.phone),
        cp.per_customer_limit,
      );
  }
  // Use one guard per row to remain below D1's 100 parameters per SQL statement.
  const statements: D1Statement[] = [];
  for (let i = 0, pos = 0; i < conditions.length; i++) {
    const n = (conditions[i].match(/\?/g) || []).length;
    statements.push(
      q(
        db,
        "INSERT INTO native_tx_guard(key,ok) VALUES(?,CASE WHEN " +
          conditions[i] +
          " THEN 1 ELSE 0 END)",
        id + ":" + i,
        ...args.slice(pos, pos + n),
      ),
    );
    pos += n;
  }
  const shipping = {
    ...c.area,
    amount: quote.shipping,
    enabled: Boolean(c.area.enabled),
    business_days: Boolean(c.area.business_days),
  };
  statements.push(
    q(
      db,
      "UPDATE native_sequences SET value=value+1 WHERE name='order_number'",
    ),
  );
  statements.push(
    q(
      db,
      "INSERT INTO orders(id,public_token,idempotency_key,request_hash,user_id,customer,shipping,subtotal,discount,shipping_amount,total,demo,order_number,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?, 'MKS-'||strftime('%Y','now')||'-'||printf('%07d',(SELECT value FROM native_sequences WHERE name='order_number')),?)",
      id,
      token,
      key,
      requestHash,
      user,
      JSON.stringify({...customer,...(activitySourceInput.safeParse(a.p_activity_source).success ? {activity_source:a.p_activity_source} : {})}),
      JSON.stringify(shipping),
      quote.subtotal,
      quote.discount,
      quote.shipping,
      quote.total,
      Number(c.demo),
      stamp,
    ),
  );
  if(!c.demo)
    statements.push(markCartRecovered(db,safe(a.p_recovery_cart_id),user,customer.email?String(customer.email).trim().toLowerCase():null,id,stamp));
  if (!c.demo && a.p_order_email_enabled === true) {
    statements.push(...orderMailStatements(db,id,customer.email,a.p_order_email_admin,a.p_order_email_locale,a.p_order_email_method));
  }
  for (const item of c.items) {
    const p = c.products.find((x) => x.id === item.id)!;
    const snapshot = {
      sku: p.sku,
      name: parsed(p.name),
      manufacturer: p.manufacturer,
      category: p.category,
      price: Number(p.sale ?? p.price),
      vehicle: config,
    };
    statements.push(
      q(
        db,
        "INSERT INTO order_items(order_id,product_id,snapshot,quantity,vehicle_config_id,cost_snapshot) VALUES(?,?,?,?,?,?)",
        id,
        p.id,
        JSON.stringify(snapshot),
        item.qty,
        vehicle,
        p.cost ?? null,
      ),
    );
  }
  if (c.coupon) {
    statements.push(
      q(
        db,
        "UPDATE coupons SET redemptions=redemptions+1 WHERE code=?",
        c.coupon.code,
      ),
    );
    statements.push(
      q(
        db,
        "INSERT INTO coupon_redemptions(order_id,code) VALUES(?,?)",
        id,
        c.coupon.code,
      ),
    );
  }
  statements.push(
    q(
      db,
      "INSERT INTO order_status_events(order_id,status) VALUES(?,'pending_confirmation')",
      id,
    ),
  );
  if (user)
    statements.push(q(db, "DELETE FROM member_carts WHERE user_id=?", user));
  statements.push(
    q(db, "DELETE FROM native_tx_guard WHERE key LIKE ?", id + ":%"),
  );
  try {
    const b = await db.batch(statements);
    if (b.some((x) => !x.success)) throw Error("native transaction failed");
  } catch (e) {
    const repeat = await first(
      db,
      "SELECT public_token,request_hash FROM orders WHERE idempotency_key=?",
      key,
    );
    if (repeat) {
      if (repeat.request_hash === requestHash)
        return { token: repeat.public_token };
      throw Error("Idempotency key reused with different request");
    }
    throw Error("Order total changed. Review your order again.");
  }
  return { token };
}
export async function consumeRateLimit(db: D1Database, a: Row) {
  const stamp = now(),
    cutoff = new Date(Date.now() - 60000).toISOString();
  const r = await q(
    db,
    "INSERT INTO rate_limits(key,count,window_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN window_at<=? THEN 1 ELSE count+1 END,window_at=CASE WHEN window_at<=? THEN excluded.window_at ELSE window_at END RETURNING count",
    String(a.p_key),
    stamp,
    cutoff,
    cutoff,
  ).first<{ count: number }>();
  return Number(r?.count) <= Number(a.p_limit);
}

