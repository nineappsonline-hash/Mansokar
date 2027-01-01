import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/db";
import { nativeEnv } from "@/lib/native/client";
import { enforceRate } from "@/lib/rate-limit";
import { activityConsentCookie } from "@/lib/store-activity";
import { canonicalCartItems } from "@/lib/cart";
import { saveRecoveryCart } from "@/lib/native/abandoned-carts";
import { readLimited } from "@/lib/body";
const schema=z.object({id:z.uuid(),items:z.array(z.object({id:z.string().min(1).max(100),qty:z.number().int().min(1).max(99)})).max(40),locale:z.enum(["ar","en"]),email:z.string().max(254).optional(),optIn:z.boolean().optional()});
export async function POST(request:NextRequest){
  if(request.headers.get("origin")!==new URL(request.url).origin)return new Response(null,{status:403});
  // Preview shares the production D1: never write customer data from previews.
  if(!["mopc.store","www.mopc.store"].includes(new URL(request.url).hostname))return new Response(null,{status:403});
  try{
    await enforceRate(request,"cart-recovery",30);
    const b=schema.parse(JSON.parse((await readLimited(request,16000)).toString("utf8")));
    const user=await currentUser();
    const {DB}=nativeEnv();
    await saveRecoveryCart(DB,{...b,items:canonicalCartItems(b.items),userId:user?.id,allowAnonymous:request.cookies.get(activityConsentCookie)?.value==="yes"});
    return NextResponse.json({saved:true},{headers:{"Cache-Control":"no-store"}});
  }catch{return NextResponse.json({saved:false},{status:400,headers:{"Cache-Control":"no-store"}});}
}
