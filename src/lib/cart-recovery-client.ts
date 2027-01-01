import { readCanonicalCart } from "./cart";
const KEY="mopc-recovery-cart";
const CONSENT="mopc-recovery-consent";
export function recoveryCartId(){
  try {
  let id=localStorage.getItem(KEY);
  if(!id||!/^[a-f0-9-]{36}$/i.test(id)){id=crypto.randomUUID();localStorage.setItem(KEY,id);}
  return id;
  } catch { return undefined; }
}
export function rotateRecoveryCart(){try{localStorage.removeItem(KEY);localStorage.removeItem(CONSENT);}catch{}}
export function rememberCartConsent(email:string,optIn:boolean){
  if(optIn)localStorage.setItem(CONSENT,email);
  else localStorage.removeItem(CONSENT);
}
export function readCartConsent(){return localStorage.getItem(CONSENT)??"";}
export async function syncRecoveryCart(locale:"ar"|"en",options?:{email:string;optIn:boolean}){
  try{
    const id=recoveryCartId(),items=readCanonicalCart();
    if(!id)return;
    if(!items.length&&!options){rotateRecoveryCart();}
    await fetch("/api/cart-recovery",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,items,locale,...options}),keepalive:true});
  }catch{/* Cart and checkout remain usable if tracking fails. */}
}
