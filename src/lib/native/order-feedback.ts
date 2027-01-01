import { z } from "zod";
import type { D1Database } from "./d1";
export const feedbackInput = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).default(""),
});
type Feedback = {order_id: string; rating: number; comment: string; created_at: string; order_number?: string};
export async function storedOrderFeedback(db: D1Database, id: string) {
  try {
    return await db.prepare("SELECT order_id FROM order_feedback WHERE order_id=?").bind(id).first<{order_id: string}>();
  } catch (error) {
    if (/no such table.*order_feedback/i.test(String(error))) return undefined;
    throw error;
  }
}
export async function recentOrderFeedback(db: D1Database) {
  try {
    const result = await db.prepare("SELECT f.*, o.order_number FROM order_feedback f JOIN orders o ON o.id=f.order_id ORDER BY f.created_at DESC LIMIT 100").all<Feedback>();
    return result.results;
  } catch(error) {
    if (/no such table.*order_feedback/i.test(String(error))) return undefined;
    throw error;
  }
}
export async function saveOrderFeedback(db: D1Database, input: z.infer<typeof feedbackInput>) {
  const {token,rating,comment}=feedbackInput.parse(input);
  // Eligibility and uniqueness checked atomically. No customer or token stored.
  const result = await db.prepare("INSERT INTO order_feedback(order_id,rating,comment) SELECT id,?,? FROM orders WHERE public_token=? AND status='delivered' AND demo=0 ON CONFLICT(order_id) DO NOTHING").bind(rating,comment,token).run();
  if (result.meta?.changes === 1) return "saved";
  const existing = await db.prepare("SELECT f.order_id FROM order_feedback f JOIN orders o ON o.id=f.order_id WHERE o.public_token=? AND o.status='delivered' AND o.demo=0").bind(token).first();
  return existing ? "already" : "ineligible";
}
