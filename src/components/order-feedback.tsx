"use client";
import { useState } from "react";
import type { Locale } from "@/lib/catalog";
export function OrderFeedback({locale,token,submitted}:{locale:Locale;token:string;submitted:boolean}) {
  const ar=locale==="ar";
  const [rating,setRating]=useState(0);
  const [comment,setComment]=useState("");
  const [busy,setBusy]=useState(false);
  const [done,setDone]=useState(submitted);
  const [error,setError]=useState(false);
  return <section className="stack" aria-labelledby="feedback-title" style={{borderTop:"1px solid #dedede",paddingTop:16,marginTop:16}}>
    <h2 id="feedback-title">{ar?"قيّم تجربتك":"Rate your experience"}</h2>
    {done ? <p role="status">{ar?"شكرًا، تقييمك وصل لفريق موبِك.":"Thank you. Your feedback has been received by MOPC."}</p> :
    <form className="stack" onSubmit={async event=>{
      event.preventDefault();
      if (!rating || busy) return;
      setBusy(true);setError(false);
      try {
        const response=await fetch("/api/order-feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,rating,comment}),referrerPolicy:"no-referrer"});
        if (!response.ok) throw Error("feedback");
        setDone(true);
      } catch {setError(true);} finally {setBusy(false);}
    }}>
      <p>{ar?"رأيك بيساعدنا نحسّن الخدمة. التقييم خاص بفريق المتجر، ومش محتاج إيميل.":"Help us improve. Your feedback is private to our team and no email is required."}</p>
      <fieldset disabled={busy} style={{border:0,padding:0,margin:0}}><legend>{ar?"التقييم من 1 إلى 5":"Rating from 1 to 5"}</legend>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{[1,2,3,4,5].map(n=><label key={n} style={{display:"inline-flex",alignItems:"center",gap:4,minHeight:44}}><input type="radio" name="rating" required checked={rating===n} onChange={()=>setRating(n)} value={n}/>{n} ★</label>)}</div></fieldset>
      <label>{ar?"ملاحظات (اختياري)":"Comment (optional)"}<textarea rows={3} value={comment} maxLength={1000} disabled={busy} onChange={e=>setComment(e.target.value)}/></label>
      <button className="button" disabled={!rating||busy}>{busy?(ar?"جاري الإرسال…":"Sending…"):(ar?"إرسال التقييم":"Send feedback")}</button>
      {error&&<p role="alert">{ar?"التقييم ما اتسجلش. جرّب تاني بعد شوية.":"Feedback could not be saved. Please try again later."}</p>}
    </form>}
  </section>
}
