import type { NextRequest } from "next/server";
import { nativeEnv } from "@/lib/native/client";
import { restoreCart } from "@/lib/native/abandoned-carts";
import { enforceRate } from "@/lib/rate-limit";
export async function POST(request:NextRequest){
  const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"};
  if(request.headers.get("origin")!==new URL(request.url).origin||!["mopc.store","www.mopc.store"].includes(new URL(request.url).hostname))return new Response(null,{status:403,headers});
  try{
    await enforceRate(request,"cart-restore",12);
    const {token}=await request.json();
    if(typeof token!=="string"||!/^[a-f0-9]{64}$/.test(token))return new Response(null,{status:400,headers});
    const result=await restoreCart(nativeEnv().DB,token);
    if(!result)return new Response(null,{status:404,headers});
    return Response.json({items:result.items,code:result.code},{headers});
  }catch{return new Response(null,{status:400,headers});}
}
