import { randomUUID } from "node:crypto";
import { nativeTables } from "./schema";
import { type D1Database, type D1Statement, type Row, type Value } from "./d1";
const stamp = () => new Date().toISOString();
const q = (db: D1Database, s: string, ...v: Value[]) =>
  db.prepare(s).bind(...v);
const get = (db: D1Database, s: string, ...v: Value[]) =>
  q(db, s, ...v).first();
const rows = async (db: D1Database, s: string, ...v: Value[]) =>
  (await q(db, s, ...v).all()).results;
const id = (s: string) => '"' + s.replaceAll('"', '""') + '"';
const nullable = (v: any) => (v == null ? null : String(v));
async function tx(db: D1Database, ss: D1Statement[]) {
  if (ss.length) {
    const r = await db.batch(ss);
    if (r.some((x) => !x.success)) throw Error("Native transaction failed");
    return r;
  }
  return [];
}
function value(table: string, key: string, v: any): Value {
  const kind = nativeTables[table]?.columns[key];
  if (!kind) throw Error("Invalid field");
  if (v == null) return null;
  if (kind === "jsonb") return JSON.stringify(v);
  if (kind === "boolean") return Number(v === true || v === 1);
  if (kind === "bigint" || kind === "integer") {
    const n = Number(v);
    if (!Number.isSafeInteger(n)) throw Error("Invalid number");
    return n;
  }
  return String(v);
}
function write(
  db: D1Database,
  table: string,
  payload: Row,
  conflict?: string[],
  ignore = false,
) {
  const keys = Object.keys(payload);
  if (!nativeTables[table] || !keys.length)
    throw Error("Invalid native record");
  let sql =
    "INSERT INTO " +
    id(table) +
    "(" +
    keys.map(id).join(",") +
    ") VALUES(" +
    keys.map(() => "?").join(",") +
    ")";
  if (conflict) {
    for (const c of conflict) {
      if (!nativeTables[table].columns[c]) throw Error("Invalid key");
    }
    const update = keys.filter((x) => !conflict.includes(x));
    sql +=
      " ON CONFLICT(" +
      conflict.map(id).join(",") +
      ") DO " +
      (ignore || !update.length
        ? "NOTHING"
        : "UPDATE SET " +
          update.map((k) => id(k) + "=excluded." + id(k)).join(","));
  }
  return q(db, sql, ...keys.map((k) => value(table, k, payload[k])));
}
function update(
  db: D1Database,
  table: string,
  payload: Row,
  key: string,
  k: Value,
) {
  const keys = Object.keys(payload);
  if (!keys.length) throw Error("Empty record");
  return q(
    db,
    "UPDATE " +
      id(table) +
      " SET " +
      keys.map((x) => id(x) + "=?").join(",") +
      " WHERE " +
      id(key) +
      "=?",
    ...keys.map((c) => value(table, c, payload[c])),
    k,
  );
}
function audit(db: D1Database, actor: string, action: string, details: Row) {
  return write(db, "admin_audit_logs", { user_id: actor, action, details });
}
function guard(
  db: D1Database,
  k: string,
  condition: string,
  ...values: Value[]
) {
  return q(
    db,
    "INSERT INTO native_tx_guard(key,ok) VALUES(?,CASE WHEN " +
      condition +
      " THEN 1 ELSE 0 END)",
    k,
    ...values,
  );
}
function release(db: D1Database, k: string) {
  return q(db, "DELETE FROM native_tx_guard WHERE key=?", k);
}
async function requireAdmin(db: D1Database, actor: string) {
  if (
    !(await get(
      db,
      "SELECT user_id FROM admins WHERE user_id=? AND enabled=1",
      actor,
    ))
  )
    throw Error("Forbidden");
}
function adminGuard(db: D1Database, actor: string, k: string) {
  return guard(
    db,
    k,
    "EXISTS(SELECT 1 FROM admins WHERE user_id=? AND enabled=1)",
    actor,
  );
}
export async function garageChange(db: D1Database, a: Row) {
  const u = String(a.p_user),
    action = String(a.p_action),
    vehicle = nullable(a.p_vehicle),
    key = nullable(a.p_id),
    nickname = nullable(a.p_nickname),
    s: D1Statement[] = [];
  if (action === "delete") {
    s.push(
      q(db, "DELETE FROM garage_vehicles WHERE id=? AND user_id=?", key, u),
    );
  } else if (action === "save" || action === "active") {
    if (!vehicle) throw Error("Vehicle not found");
    if (
      key &&
      !(await get(
        db,
        "SELECT id FROM garage_vehicles WHERE id=? AND user_id=?",
        key,
        u,
      ))
    )
      throw Error("Vehicle not found");
    if (action === "active")
      s.push(
        q(db, "UPDATE garage_vehicles SET is_active=0 WHERE user_id=?", u),
      );
    if (key)
      s.push(
        q(
          db,
          "UPDATE garage_vehicles SET vehicle_config_id=?,nickname=?,is_active=CASE WHEN ?='active' THEN 1 ELSE is_active END WHERE id=? AND user_id=?",
          vehicle,
          nickname,
          action,
          key,
          u,
        ),
      );
    else
      s.push(
        q(
          db,
          "INSERT INTO garage_vehicles(user_id,vehicle_config_id,nickname,is_active) VALUES(?,?,?,?) ON CONFLICT(user_id,vehicle_config_id) DO UPDATE SET nickname=coalesce(excluded.nickname,garage_vehicles.nickname),is_active=CASE WHEN excluded.is_active=1 THEN 1 ELSE garage_vehicles.is_active END",
          u,
          vehicle,
          nickname,
          Number(action === "active"),
        ),
      );
  } else throw Error("Invalid garage action");
  s.push(
    q(
      db,
      "UPDATE garage_vehicles SET is_active=1 WHERE id=(SELECT id FROM garage_vehicles WHERE user_id=? ORDER BY id LIMIT 1) AND NOT EXISTS(SELECT 1 FROM garage_vehicles WHERE user_id=? AND is_active=1)",
      u,
      u,
    ),
  );
  await tx(db, s);
  const r = await get(
    db,
    "SELECT vehicle_config_id FROM garage_vehicles WHERE user_id=? AND is_active=1",
    u,
  );
  return { vehicle: r?.vehicle_config_id ?? null };
}
export async function createInquiry(db: D1Database, a: Row) {
  const d = a.p_details || {},
    vehicle = nullable(a.p_vehicle),
    u = nullable(a.p_user),
    upload = nullable(a.p_upload);
  if (
    !vehicle &&
    (!["opel", "peugeot", "citroen", "mg", "chevrolet"].includes(d.make) ||
      !d.model ||
      !d.engine ||
      Number(d.year) < 1950 ||
      Number(d.year) > 2100)
  )
    throw Error("Vehicle details required");
  const s: D1Statement[] = [],
    key = randomUUID(),
    inquiry = randomUUID();
  let image: string | null = null;
  if (upload) {
    const cutoff = new Date(Date.now() - 900000).toISOString();
    const r = await get(
      db,
      "SELECT path FROM pending_uploads WHERE token=? AND claimed=0 AND created_at>?",
      upload,
      cutoff,
    );
    if (!r) throw Error("Upload expired or already used");
    image = r.path;
    s.push(
      guard(
        db,
        key,
        "EXISTS(SELECT 1 FROM pending_uploads WHERE token=? AND claimed=0 AND created_at>?)",
        upload,
        cutoff,
      ),
      q(db, "UPDATE pending_uploads SET claimed=1 WHERE token=?", upload),
    );
  }
  s.push(
    write(db, "part_requests", {
      id: inquiry,
      contact: a.p_contact,
      vehicle_config_id: vehicle,
      vehicle_details: vehicle ? {} : d,
      description: a.p_description,
      user_id: u,
      consent: true,
      image_path: image,
    }),
  );
  if (upload) s.push(release(db, key));
  await tx(db, s);
  return inquiry;
}
export async function adminCustomers(db: D1Database, a: Row) {
  await requireAdmin(db, String(a.p_actor));
  const term = String(a.p_query || "")
      .toLowerCase()
      .slice(0, 100),
    page = Math.max(1, Math.min(10000, Number(a.p_page) || 1));
  const where =
    "WHERE (?='' OR instr(lower(coalesce(u.email,'')||' '||coalesce(p.name,'')||' '||coalesce(p.phone,'')),?)>0)";
  const c = await get(
    db,
    "SELECT count(*) n FROM auth_users u LEFT JOIN profiles p ON p.user_id=u.id " +
      where,
    term,
    term,
  );
  const list = await rows(
    db,
    "SELECT u.id user_id,u.email,CASE WHEN u.email_confirmed_at IS NULL THEN 0 ELSE 1 END verified,p.name,p.phone,p.locale FROM auth_users u LEFT JOIN profiles p ON p.user_id=u.id " +
      where +
      " ORDER BY u.created_at DESC,u.id LIMIT 50 OFFSET ?",
    term,
    term,
    (page - 1) * 50,
  );
  return {
    total: c?.n ?? 0,
    members: list.map((x) => ({ ...x, verified: Boolean(x.verified) })),
  };
}
export async function adminMessage(db: D1Database, a: Row) {
  const actor = String(a.p_actor),
    key = randomUUID(),
    message = String(a.p_message),
    status = String(a.p_status);
  await requireAdmin(db, actor);
  if (!["new", "read", "replied", "closed"].includes(status))
    throw Error("Invalid message status");
  if (!(await get(db, "SELECT id FROM contact_messages WHERE id=?", message)))
    throw Error("Message not found");
  await tx(db, [
    adminGuard(db, actor, key),
    q(db, "UPDATE contact_messages SET status=? WHERE id=?", status, message),
    audit(db, actor, "admin-message", { record: message, status }),
    release(db, key),
  ]);
}
export async function adminInventory(db: D1Database, a: Row) {
  const actor = String(a.p_actor),
    product = String(a.p_product),
    quantity = a.p_quantity == null ? null : Number(a.p_quantity),
    threshold = Number(a.p_threshold),
    prev = a.p_expected_quantity == null ? null : Number(a.p_expected_quantity),
    prevThreshold = Number(a.p_expected_threshold),
    key = randomUUID();
  await requireAdmin(db, actor);
  if (
    (quantity != null &&
      (!Number.isInteger(quantity) || quantity < 0 || quantity > 10000000)) ||
    !Number.isInteger(threshold) ||
    threshold < 0 ||
    threshold > 1000000
  )
    throw Error("Invalid counted inventory input");
  if (!(await get(db, "SELECT id FROM products WHERE id=?", product)))
    throw Error("Unknown product");
  const current = await get(
    db,
    "SELECT quantity,low_stock_threshold FROM product_inventory WHERE product_id=?",
    product,
  );
  if (
    (current?.quantity ?? null) !== prev ||
    Number(current?.low_stock_threshold ?? 5) !== prevThreshold
  )
    throw Error("Inventory changed since page load. Refresh before saving");
  if (
    quantity === null &&
    (await get(
      db,
      "SELECT product_id FROM order_inventory_reservations WHERE product_id=? AND released_at IS NULL LIMIT 1",
      product,
    ))
  )
    throw Error(
      "Cannot clear counted quantity while orders have active reservations",
    );
  await tx(db, [
    adminGuard(db, actor, key + ":admin"),
    guard(
      db,
      key + ":stock",
      "(SELECT quantity FROM product_inventory WHERE product_id=?) IS ? AND coalesce((SELECT low_stock_threshold FROM product_inventory WHERE product_id=?),5)=? AND (? IS NOT NULL OR NOT EXISTS(SELECT 1 FROM order_inventory_reservations WHERE product_id=? AND released_at IS NULL))",
      product,
      prev,
      product,
      prevThreshold,
      quantity,
      product,
    ),
    write(
      db,
      "product_inventory",
      {
        product_id: product,
        quantity,
        low_stock_threshold: threshold,
        updated_at: stamp(),
        updated_by: actor,
      },
      ["product_id"],
    ),
    audit(db, actor, "admin-inventory-update", {
      product_id: product,
      before: { quantity: prev, low_stock_threshold: prevThreshold },
      after: { quantity, low_stock_threshold: threshold },
    }),
    release(db, key + ":admin"),
    release(db, key + ":stock"),
  ]);
}
export async function recordPayment(db: D1Database, a: Row) {
  const provider = String(a.p_provider),
    event = String(a.p_event),
    order = String(a.p_order),
    amount = Number(a.p_amount),
    status = String(a.p_status),
    reference = nullable(a.p_reference),
    key = randomUUID();
  if (!["paid", "failed", "refunded"].includes(status))
    throw Error("Invalid payment status");
  const existing = await get(
    db,
    "SELECT event_id FROM payment_events WHERE provider=? AND event_id=?",
    provider,
    event,
  );
  if (existing) return false;
  const o = await get(
    db,
    "SELECT total,payment_status FROM orders WHERE id=?",
    order,
  );
  if (!o || Number(o.total) !== amount) throw Error("Payment amount mismatch");
  // A delayed failed webhook cannot downgrade an already-paid order.
  if (o.payment_status === "paid" && status === "failed") return false;
  try {
    await tx(db, [
      guard(
        db,
        key,
        "EXISTS(SELECT 1 FROM orders WHERE id=? AND total=? AND payment_status=?)",
        order,
        amount,
        o.payment_status,
      ),
      write(db, "payment_events", {
        provider,
        event_id: event,
        metadata: { order_id: order, status, amount },
      }),
      write(db, "payments", {
        order_id: order,
        provider,
        reference,
        amount,
        status,
        idempotency_key: provider + ":" + event,
      }),
      q(db, "UPDATE orders SET payment_status=? WHERE id=?", status, order),
      release(db, key),
    ]);
    return true;
  } catch (e) {
    if (
      await get(
        db,
        "SELECT event_id FROM payment_events WHERE provider=? AND event_id=?",
        provider,
        event,
      )
    )
      return false;
    throw e;
  }
}
export async function verifyTransfer(db: D1Database, a: Row) {
  const actor = String(a.p_actor),
    transfer = String(a.p_transfer),
    status = String(a.p_status),
    key = randomUUID();
  await requireAdmin(db, actor);
  if (!["verified", "rejected"].includes(status))
    throw Error("Invalid transfer status");
  const t = await get(
    db,
    "SELECT * FROM manual_transfers WHERE id=?",
    transfer,
  );
  if (!t) throw Error("Unknown transfer");
  if (t.status !== "pending") throw Error("Transfer already reviewed");
  const order = await get(db, "SELECT * FROM orders WHERE id=?", t.order_id);
  if (!order) throw Error("Unknown order");
  if (
    status === "verified" &&
    (t.amount !== order.total ||
      t.method !== order.payment_method ||
      order.payment_status === "paid")
  )
    throw Error("Transfer does not match order");
  const s = [
    adminGuard(db, actor, key + ":admin"),
    guard(
      db,
      key + ":transfer",
      "EXISTS(SELECT 1 FROM manual_transfers WHERE id=? AND status='pending') AND EXISTS(SELECT 1 FROM orders WHERE id=? AND total=? AND payment_method=? AND payment_status=?)",
      transfer,
      order.id,
      order.total,
      order.payment_method,
      order.payment_status,
    ),
    q(db, "UPDATE manual_transfers SET status=? WHERE id=?", status, transfer),
  ];
  if (status === "verified")
    s.push(
      write(db, "payments", {
        order_id: order.id,
        provider: t.method,
        reference: t.reference,
        amount: order.total,
        status: "paid",
        idempotency_key: "manual:" + transfer,
      }),
    );
  s.push(
    q(
      db,
      "UPDATE orders SET payment_status=? WHERE id=?",
      status === "verified" ? "paid" : "failed",
      order.id,
    ),
    audit(db, actor, "admin-verify-transfer", {
      transfer,
      order: order.id,
      status,
    }),
    release(db, key + ":admin"),
    release(db, key + ":transfer"),
  );
  await tx(db, s);
}
export async function reconcilePayment(db: D1Database, a: Row) {
  const actor = String(a.p_actor),
    order = String(a.p_order),
    reference = String(a.p_reference || "").trim(),
    note = String(a.p_note || "").trim(),
    key = randomUUID();
  await requireAdmin(db, actor);
  if (reference.length < 6 || note.length < 12)
    throw Error("Payment reference and verification note are required");
  const o = await get(db, "SELECT * FROM orders WHERE id=?", order);
  if (!o) throw Error("Order not found");
  if (
    ["paid", "refunded", "partially_refunded"].includes(o.payment_status) ||
    ["cancelled", "returned"].includes(o.status)
  )
    throw Error("Cannot reconcile order");
  await tx(db, [
    adminGuard(db, actor, key + ":admin"),
    guard(
      db,
      key + ":order",
      "EXISTS(SELECT 1 FROM orders WHERE id=? AND payment_status=? AND status=?) AND NOT EXISTS(SELECT 1 FROM orders WHERE payment_reference=? AND id<>?)",
      order,
      o.payment_status,
      o.status,
      reference,
      order,
    ),
    q(
      db,
      "UPDATE orders SET payment_status='paid',payment_reference=? WHERE id=?",
      reference,
      order,
    ),
    audit(db, actor, "admin-payment-reconcile", {
      order_id: order,
      payment_method: o.payment_method,
      old_status: o.payment_status,
      new_status: "paid",
      reference,
      note,
      amount: o.total,
      manual_override: true,
    }),
    release(db, key + ":admin"),
    release(db, key + ":order"),
  ]);
}
export async function adminHero(db: D1Database, a: Row) {
  const actor = String(a.p_actor),
    key = randomUUID(),
    slides = a.p_slides;
  await requireAdmin(db, actor);
  if (
    !Array.isArray(slides) ||
    slides.length > 10 ||
    a.p_interval < 3 ||
    a.p_interval > 30 ||
    typeof a.p_autoplay !== "boolean"
  )
    throw Error("Invalid slideshow settings");
  const s = [
    adminGuard(db, actor, key),
    q(db, "DELETE FROM hero_slides WHERE position BETWEEN 0 AND 9"),
    ...slides.map((x, i) =>
      write(db, "hero_slides", {
        id: x.id,
        path: x.path,
        alt: x.alt,
        enabled: x.enabled,
        position: i,
      }),
    ),
    write(
      db,
      "site_settings",
      {
        key: "hero_slideshow",
        value: { intervalSeconds: a.p_interval, autoplay: a.p_autoplay },
      },
      ["key"],
    ),
    audit(db, actor, "admin-hero-slides", {
      slides: slides.length,
      intervalSeconds: a.p_interval,
      autoplay: a.p_autoplay,
    }),
    release(db, key),
  ];
  await tx(db, s);
}
const transitions: Record<string, string[]> = {
  pending_confirmation: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["returned"],
};
function images(db: D1Database, product: string, values: Row[]) {
  return [
    q(db, "DELETE FROM product_images WHERE product_id=?", product),
    ...values.map((x, i) =>
      write(db, "product_images", {
        product_id: product,
        path: x.path,
        alt: x.alt,
        position: i,
      }),
    ),
  ];
}
function fitments(db: D1Database, product: string, values: string[]) {
  return [
    q(db, "DELETE FROM product_fitments WHERE product_id=?", product),
    ...[...new Set(values)].map((x) =>
      write(db, "product_fitments", {
        product_id: product,
        vehicle_config_id: x,
      }),
    ),
  ];
}
function unmarshal(table: string, row: Row) {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [
      k,
      nativeTables[table].columns[k] === "jsonb" && typeof v === "string"
        ? JSON.parse(v)
        : nativeTables[table].columns[k] === "boolean"
          ? Boolean(v)
          : v,
    ]),
  );
}
export async function adminCommit(db: D1Database, a: Row) {
  const actor = String(a.p_actor),
    action = String(a.p_action),
    p = a.p_payload,
    key = randomUUID();
  await requireAdmin(db, actor);
  let s: D1Statement[] = [adminGuard(db, actor, key)];
  if (action === "admin-site-media") {
    if (!p.path)
      s.push(q(db, "DELETE FROM site_media WHERE slot=?", String(p.slot)));
    else
      s.push(
        write(db, "site_media", { slot: p.slot, path: p.path, alt: p.alt }, [
          "slot",
        ]),
      );
  } else if (action === "admin-customer-profile")
    s.push(
      write(
        db,
        "profiles",
        { user_id: p.user_id, name: p.name, phone: p.phone, locale: p.locale },
        ["user_id"],
      ),
    );
  else if (action === "admin-customer-note")
    s.push(
      write(db, "customer_notes", {
        user_id: p.user_id,
        author: actor,
        body: p.body,
      }),
    );
  else if (action === "admin-relations") {
    s.push(
      q(
        db,
        "DELETE FROM product_relations WHERE product_id=?",
        String(p.product),
      ),
      ...p.relations.map((r: Row) =>
        write(db, "product_relations", {
          product_id: p.product,
          related_id: r.id,
          kind: r.kind,
        }),
      ),
    );
  } else if (action === "admin-fitments")
    s.push(...fitments(db, p.product, p.vehicles));
  else if (action === "admin-images")
    s.push(...images(db, p.product, p.images));
  else if (action === "admin-import") {
    if (!Array.isArray(p) || p.length > 1000) throw Error("Invalid import");
    for (const r of p) {
      for (const m of r._vehicle_models || []) {
        s.push(
          write(
            db,
            "vehicle_brands",
            { slug: m.brand, name: m.make_name },
            ["slug"],
            true,
          ),
          write(
            db,
            "vehicle_models",
            { id: m.id, brand: m.brand, slug: m.slug, name: m.name },
            ["brand", "slug"],
            true,
          ),
        );
      }
      const current = await get(
        db,
        "SELECT * FROM products WHERE sku=?",
        String(r.sku),
      );
      const pid = current?.id ?? randomUUID();
      const merged = {
        ...(current
          ? unmarshal("products", current)
          : {
              id: pid,
              specs: {},
              editorial: {},
              partNumbers: [],
              synonyms: { ar: [], en: [] },
              seo: {},
              policy_refs: [],
              condition: "new",
            }),
        ...r,
        id: pid,
      };
      const data = Object.fromEntries(
        Object.entries(merged).filter(([k]) =>
          Object.hasOwn(nativeTables.products.columns, k),
        ),
      );
      s.push(write(db, "products", data, ["sku"]));
      if (Object.hasOwn(r, "fitments"))
        s.push(...fitments(db, pid, r.fitments));
      if (Object.hasOwn(r, "images")) s.push(...images(db, pid, r.images));
    }
  } else if (action === "admin-order") {
    const o = await get(
      db,
      "SELECT status FROM orders WHERE id=?",
      String(p.id),
    );
    if (!o) throw Error("Unknown order");
    if (o.status !== p.status) {
      if (!transitions[o.status]?.includes(p.status))
        throw Error("Invalid order status transition");
      s.push(
        guard(
          db,
          key + ":order",
          "EXISTS(SELECT 1 FROM orders WHERE id=? AND status=?)",
          String(p.id),
          o.status,
        ),
        q(
          db,
          "UPDATE orders SET status=? WHERE id=?",
          String(p.status),
          String(p.id),
        ),
        write(db, "order_status_events", { order_id: p.id, status: p.status }),
        release(db, key + ":order"),
      );
    }
    const detail = Object.fromEntries(
      ["carrier", "tracking_number", "staff_notes"]
        .filter((k) => p[k] != null)
        .map((k) => [k, p[k]]),
    );
    if (Object.keys(detail).length)
      s.push(update(db, "orders", detail, "id", String(p.id)));
  } else if (action === "admin-inquiry") {
    const detail = Object.fromEntries(
      ["status", "quoted_amount", "staff_notes"]
        .filter((k) => p[k] != null)
        .map((k) => [k, p[k]]),
    );
    s.push(update(db, "part_requests", detail, "id", String(p.id)));
  } else if (action === "admin-collect-cod") {
    const o = await get(db, "SELECT * FROM orders WHERE id=?", String(p.id));
    if (!o || o.status !== "delivered" || o.payment_method !== "cod")
      throw Error("COD can be collected only after delivery");
    if (o.payment_status !== "paid") {
      s.push(
        guard(
          db,
          key + ":cod",
          "EXISTS(SELECT 1 FROM orders WHERE id=? AND status='delivered' AND payment_method='cod' AND payment_status=?)",
          String(p.id),
          o.payment_status,
        ),
        write(
          db,
          "payments",
          {
            order_id: o.id,
            provider: "cod",
            amount: o.total,
            status: "paid",
            idempotency_key: "cod:" + o.id,
          },
          ["idempotency_key"],
          true,
        ),
        q(
          db,
          "UPDATE orders SET payment_status='paid' WHERE id=?",
          String(p.id),
        ),
        release(db, key + ":cod"),
      );
    }
  } else {
    const map: Record<string, [string, string]> = {
      "admin-campaign": ["campaigns", "id"],
      "admin-product": ["products", "sku"],
      "admin-shipping": ["shipping_areas", "id"],
      "admin-cms": ["cms_pages", "slug"],
      "admin-coupon": ["coupons", "code"],
      "admin-vehicle": ["vehicle_configs", "id"],
      "admin-generation": ["vehicle_generations", "id"],
      "admin-model": ["vehicle_models", "id"],
    };
    let tuple = map[action],
      payload = { ...p };
    if (action === "admin-settings") {
      const v = await get(
        db,
        "SELECT value FROM site_settings WHERE key='storefront'",
      );
      tuple = ["site_settings", "key"];
      payload = {
        key: "storefront",
        value: { ...(v?.value ? JSON.parse(v.value) : {}), ...p },
      };
    }
    if (action === "admin-free-shipping") {
      tuple = ["site_settings", "key"];
      payload = { key: "shipping", value: p };
    }
    if (action === "admin-taxonomy") {
      if (p.kind === "manufacturer") {
        tuple = ["manufacturers", "name"];
        payload = { name: p.name };
      } else {
        tuple = ["categories", "slug"];
        const { kind, localized, ...rest } = p;
        payload = { ...rest, name: localized };
      }
    }
    if (!tuple) throw Error("Unknown operation");
    const [table, primary] = tuple;
    if (payload[primary] == null) throw Error("Missing record key");
    if (action === "admin-coupon") {
      const couponKey=key+":recovery-coupon";
      s.push(guard(db,couponKey,"NOT EXISTS(SELECT 1 FROM abandoned_carts WHERE code=?)",String(payload[primary])));
      s.push(release(db,couponKey));
    }
    let existing = await get(
      db,
      "SELECT * FROM " + id(table) + " WHERE " + id(primary) + "=?",
      String(payload[primary]),
    );
    if (existing) {
      const changes = Object.fromEntries(
        Object.entries(payload).filter(([k]) => k !== primary),
      );
      if (Object.keys(changes).length)
        s.push(update(db, table, changes, primary, String(payload[primary])));
    } else s.push(write(db, table, payload));
  }
  s.push(
    audit(db, actor, action, {
      record:
        p.id ??
        p.sku ??
        p.slug ??
        p.code ??
        p.product ??
        p.slot ??
        p.user_id ??
        null,
      rows: Array.isArray(p) ? p.length : null,
    }),
    release(db, key),
  );
  await tx(db, s);
}

