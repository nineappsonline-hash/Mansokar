import type { NextRequest } from "next/server";
import { nativeEnv } from "@/lib/native/client";
import { unsubscribeCart } from "@/lib/native/abandoned-carts";
const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","Content-Type":"text/html; charset=utf-8","X-Robots-Tag":"noindex, nofollow"};
function page(text:string,action=""){return new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MOPC | إلغاء الاشتراك</title><body style="font:18px Tahoma,Arial,sans-serif;background:#f4f5f6;color:#142333;padding:24px"><main style="max-width:500px;margin:40px auto;background:white;padding:24px;border-radius:8px"><h1>MOPC</h1><p>'+text+'</p>'+action+'<p><a href="https://mopc.store/ar">العودة للمتجر</a></p></main></body></html>',{headers});}
function key(request:NextRequest){const t=new URL(request.url).searchParams.get("token")??"";return /^[a-f0-9]{64}$/.test(t)?t:null;}
export async function GET(request:NextRequest){
  if(!key(request))return page("الرابط غير صالح / Invalid link");
  return page("إلغاء رسائل تذكير السلة؟ / Unsubscribe from cart reminders?",'<form method="post"><button style="padding:12px 18px;background:#c73514;color:white;border:0;border-radius:6px;font:inherit">إلغاء الاشتراك / Unsubscribe</button></form>');
}
export async function POST(request:NextRequest){
  const t=key(request);
  if(!t||!["mopc.store","www.mopc.store"].includes(new URL(request.url).hostname))return new Response(null,{status:400,headers});
  try{await unsubscribeCart(nativeEnv().DB,t);return page("تم إلغاء الاشتراك / You are unsubscribed");}
  catch{return new Response(null,{status:503,headers});}
}
