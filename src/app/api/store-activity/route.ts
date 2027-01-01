import { NextResponse,type NextRequest } from "next/server";
import { activityConsentCookie,activityInput } from "@/lib/store-activity";
import { recordStoreActivity } from "@/lib/native/store-activity";
import { nativeEnv } from "@/lib/native/client";
import { enforceRate } from "@/lib/rate-limit";
import { readLimited } from "@/lib/body";
const result=(status:number)=>new NextResponse(null,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:NextRequest) {
  if (process.env.MOPC_ACTIVITY_ENABLED!=="true" || process.env.MOPC_NATIVE_PREVIEW==="true" ||
      request.headers.get("origin")!==new URL(request.url).origin ||
      request.cookies.get(activityConsentCookie)?.value!=="yes") return result(403);
  try {
    const parsed=activityInput.safeParse(JSON.parse((await readLimited(request,2048)).toString("utf8")));
    if(!parsed.success) return result(400);
    await enforceRate(request,"store-activity",120);
    await recordStoreActivity(nativeEnv().DB,parsed.data);
    return result(204);
  } catch {return result(503);}
}
