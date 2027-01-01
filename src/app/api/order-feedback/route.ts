import { NextResponse, type NextRequest } from "next/server";
import { nativeEnv } from "@/lib/native/client";
import { feedbackInput, saveOrderFeedback } from "@/lib/native/order-feedback";
import { readLimited } from "@/lib/body";
import { enforceRate } from "@/lib/rate-limit";
const reply = (status: number, result: string) => NextResponse.json({result},{status,headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
export async function POST(request: NextRequest) {
  if (process.env.MOPC_NATIVE_PREVIEW === "true" || request.headers.get("origin") !== new URL(request.url).origin) return reply(403,"unavailable");
  try {
    await enforceRate(request,"order-feedback",8);
    const input = feedbackInput.safeParse(JSON.parse((await readLimited(request,8192)).toString("utf8")));
    if (!input.success) return reply(400,"invalid");
    const result = await saveOrderFeedback(nativeEnv().DB,input.data);
    return reply(result === "ineligible" ? 404 : 200,result);
  } catch {
    return reply(503,"unavailable");
  }
}
