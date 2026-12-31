import { randomUUID } from "node:crypto";
import type { D1Database, Row, Value } from "./d1";
import { startEasyKashPayment } from "../easykash";
const q = (db: D1Database, sql: string, ...v: Value[]) =>
  db.prepare(sql).bind(...v);
const t = () => new Date().toISOString();
export async function nativeOnlineCheckout(
  db: D1Database,
  order: Row,
  method: string,
  reference: string,
  parameters: Parameters<typeof startEasyKashPayment>[0],
) {
  const current = await q(
    db,
    "SELECT * FROM native_payment_sessions WHERE order_id=?",
    order.id,
  ).first();
  if (current?.state === "ready" && current.checkout_url)
    return String(current.checkout_url);
  if (current?.state === "starting")
    throw Error("Payment session is being prepared. Please wait.");
  if (current || order.payment_reference)
    throw Error("Payment session already exists. Please contact support.");
  const lock = randomUUID();
  try {
    await db.batch([
      q(
        db,
        "INSERT INTO native_tx_guard(key,ok) VALUES(?,CASE WHEN EXISTS(SELECT 1 FROM orders WHERE id=? AND payment_reference IS NULL AND payment_status IN ('unpaid','failed')) THEN 1 ELSE 0 END)",
        lock,
        order.id,
      ),
      q(
        db,
        "INSERT INTO native_payment_sessions(order_id,reference,state,updated_at) VALUES(?,?,'starting',?)",
        order.id,
        reference,
        t(),
      ),
      q(
        db,
        "UPDATE orders SET payment_method=?,payment_status='pending',payment_reference=? WHERE id=?",
        method,
        reference,
        order.id,
      ),
      q(db, "DELETE FROM native_tx_guard WHERE key=?", lock),
    ]);
  } catch {
    const s = await q(
      db,
      "SELECT state,checkout_url FROM native_payment_sessions WHERE order_id=?",
      order.id,
    ).first();
    if (s?.state === "ready" && s.checkout_url) return String(s.checkout_url);
    throw Error("Payment session is being prepared. Please wait.");
  }
  try {
    // Provider session is requested exactly once per persisted order. Store the
    // verified hosted URL before returning it so a network retry can resume.
    const redirect = await startEasyKashPayment(parameters);
    await q(
      db,
      "UPDATE native_payment_sessions SET state='ready',checkout_url=?,updated_at=?,error_code=NULL WHERE order_id=?",
      redirect,
      t(),
      order.id,
    ).run();
    return redirect;
  } catch (e) {
    const code =
      e instanceof Error && /already used/i.test(e.message)
        ? "reference-used"
        : "gateway-response-unverified";
    await db.batch([
      q(
        db,
        "UPDATE native_payment_sessions SET state='unknown',updated_at=?,error_code=? WHERE order_id=?",
        t(),
        code,
        order.id,
      ),
      q(
        db,
        "UPDATE orders SET payment_status='failed' WHERE id=? AND payment_status='pending'",
        order.id,
      ),
    ]);
    // Do not create another provider reference when a prior response may have
    // succeeded. Reconciliation is needed to avoid duplicate payment links.
    throw Error("Payment session already exists. Please contact support.");
  }
}
export async function nativeManualCheckout(
  db: D1Database,
  order: Row,
  method: string,
  imageToken: string,
) {
  const existing = await q(
    db,
    "SELECT method FROM manual_transfers WHERE order_id=?",
    order.id,
  ).first();
  if (existing) {
    if (existing.method !== method)
      throw Error("Payment session already exists. Please contact support.");
    return;
  }
  const key = randomUUID(),
    cutoff = new Date(Date.now() - 900000).toISOString(),
    upload = await q(
      db,
      "SELECT path FROM pending_uploads WHERE token=? AND claimed=0 AND created_at>?",
      imageToken,
      cutoff,
    ).first();
  if (!upload) throw Error("Payment proof expired or already used");
  await db.batch([
    q(
      db,
      "INSERT INTO native_tx_guard(key,ok) VALUES(?,CASE WHEN EXISTS(SELECT 1 FROM pending_uploads WHERE token=? AND claimed=0 AND created_at>?) AND NOT EXISTS(SELECT 1 FROM manual_transfers WHERE order_id=?) AND EXISTS(SELECT 1 FROM orders WHERE id=? AND payment_reference IS NULL AND payment_status<>'paid') THEN 1 ELSE 0 END)",
      key,
      imageToken,
      cutoff,
      order.id,
      order.id,
    ),
    q(db, "UPDATE pending_uploads SET claimed=1 WHERE token=?", imageToken),
    q(
      db,
      "INSERT INTO manual_transfers(order_id,method,reference,proof_path,amount,status) VALUES(?,?,?,?,?,'pending')",
      order.id,
      method,
      order.order_number,
      upload.path,
      order.total,
    ),
    q(
      db,
      "UPDATE orders SET payment_method=?,payment_status='pending' WHERE id=?",
      method,
      order.id,
    ),
    q(db, "DELETE FROM native_tx_guard WHERE key=?", key),
  ]);
}
