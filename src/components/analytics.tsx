"use client";
import { useEffect,useState } from "react";
import { usePathname,useSearchParams } from "next/navigation";
import { activityConsentCookie,activitySourceKey,activityPage,activityInput,activitySourceInput,sourceFromReferrer } from "@/lib/store-activity";
import type { Locale } from "@/lib/catalog";
import styles from "./analytics-consent.module.css";

export function Analytics({locale,enabled}:{locale:Locale;enabled:boolean}) {
  const [consent,setConsent]=useState<string|null>("loading");
  const path=usePathname(), params=useSearchParams();
  const page=activityPage(path || "");
  const ar=locale==="ar";
  useEffect(()=>{
    try {setConsent(localStorage.getItem(activityConsentCookie));} catch {setConsent("no");}
  },[]);
  function choose(value:"yes"|"no"|"reset") {
    try {
      if(value==="reset") localStorage.removeItem(activityConsentCookie);
      else localStorage.setItem(activityConsentCookie,value);
      if(value!=="yes") sessionStorage.removeItem(activitySourceKey);
      document.cookie=activityConsentCookie+"="+(value==="reset"?"":value)+";path=/;max-age="+(value==="reset"?0:31536000)+";SameSite=Lax;Secure";
      setConsent(value==="reset"?null:value);
    } catch {setConsent("no");}
  }
  useEffect(()=>{
    if(!enabled || consent!=="yes" || !page) return;
    let source=sourceFromReferrer(document.referrer,location.hostname);
    try {
      const saved=activitySourceInput.safeParse(sessionStorage.getItem(activitySourceKey));
      if(saved.success) source=saved.data;
      sessionStorage.setItem(activitySourceKey,source);
    } catch { /* Source stays an ephemeral category only. */ }
    const track=(event:unknown)=>{
      const data=activityInput.safeParse({event,source,locale,page});
      if(!data.success)return;
      fetch("/api/store-activity",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data.data),keepalive:true,referrerPolicy:"no-referrer"}).catch(()=>{});
    };
    track("page_view");
    if(page==="product")track("view_item");
    if(page==="checkout")track("begin_checkout");
    if(page==="catalog"&&params.has("q")){
      track("search");
      if(/^[a-z0-9 .-]{3,60}$/i.test(params.get("q")||"")&&/\d/.test(params.get("q")||""))track("part_number_searched");
    }
    if((page==="model"&&params.has("year"))||params.has("vehicle"))track("vehicle_selected");
    if(page==="product"&&(params.has("vehicle")||params.has("year"))){
      const compatibility=document.querySelector<HTMLElement>("[data-compatibility-result]")?.dataset.compatibilityResult;
      if(compatibility){track("compatibility_checked");if(compatibility==="confirmed")track("compatibility_confirmed");}
    }
    const click=(e:MouseEvent)=>{
      const target=e.target instanceof Element?e.target.closest<HTMLElement>("[data-analytics]"):null;
      if(["select_item","model_to_product"].includes(target?.dataset.analytics||""))track("select_item");
    };
    const custom=(e:Event)=>track((e as CustomEvent).detail?.event);
    document.addEventListener("click",click);
    window.addEventListener("analytics-event",custom);
    return()=>{document.removeEventListener("click",click);window.removeEventListener("analytics-event",custom);};
  },[enabled,consent,path,params,locale,page]);
  if(!enabled||!page||consent==="loading")return null;
  return consent===null?<aside className={`consent-banner ${styles.banner}`} aria-label={ar?"تفضيلات الخصوصية":"Privacy preferences"}>
    <div className={styles.copy}>
      <p className={styles.title}>{ar?"تسمح بإحصاءات استخدام المتجر لتحسين تجربتك؟":"Allow store usage statistics to improve your experience?"}</p>
      <p className={styles.description}>{ar?"الموافقة اختيارية، والإحصاءات مش بتتبعت لجهات خارجية.":"This is optional. Statistics are not sent to external analytics providers."}</p>
      <details className={styles.details}><summary>{ar?"تفاصيل الخصوصية":"Privacy details"}</summary><p>{ar?"الإحصاءات بتشمل الزيارات والتفاعلات ومصدر الزيارة العام، وممكن نربط المصدر بالطلب عند الشراء. لا تشمل بيانات التواصل أو نص البحث. تقدر تغير اختيارك في أي وقت.":"Statistics include visits, interactions and broad traffic-source categories, which may be associated with an order if you purchase. They exclude contact details and search text. You can change your choice at any time."}</p></details>
    </div>
    <div className={styles.actions}>
      <button type="button" className={styles.choice} onClick={()=>choose("no")}>{ar?"رفض":"Reject"}</button>
      <button type="button" className={styles.choice} onClick={()=>choose("yes")}>{ar?"موافقة":"Accept"}</button>
    </div>
  </aside>:<button type="button" className={styles.preferences} onClick={()=>choose("reset")}>{ar?"تفضيلات الخصوصية":"Privacy preferences"}</button>;
}
