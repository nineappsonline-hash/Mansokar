import Link from "next/link";
import { nativeEnv } from "@/lib/native/client";
import { listAbandonedCarts } from "@/lib/native/abandoned-carts";
import styles from "./admin-abandoned-carts.module.css";
const labels:Record<string,string>={active:"متروكة",sending:"جارٍ الإرسال",sent:"تم الإرسال",failed:"تعذر الإرسال",recovered:"تم الطلب",unsubscribed:"ألغى الاشتراك"};
const money=(n:number)=>new Intl.NumberFormat("ar-EG",{style:"currency",currency:"EGP",maximumFractionDigits:2}).format(n/100);
const date=(v:string)=>new Intl.DateTimeFormat("ar-EG",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Cairo"}).format(new Date(v));
export async function AdminAbandonedCarts({page}:{page:number}){
  const {summary,rows}=await listAbandonedCarts(nativeEnv().DB,Date.now(),page);
  const metrics=[["السلات المتروكة",Number(summary.total??0)],["قيمة السلات المفتوحة",money(Number(summary.value??0))],["العروض المُرسلة",Number(summary.sent??0)],["طلبات بعد إرسال العرض",Number(summary.recovered??0)]];
  return <div className={styles.root}>
    <div className={styles.metrics}>{metrics.map(([label,value])=><div className="panel" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <section className="panel">
      <div className={styles.head}><div><h2>السلات المتروكة</h2><p>بعد ساعتين من آخر نشاط. العرض 5% لمدة 24 ساعة للعميل الموافق على التذكير.</p></div><Link className="button secondary" href="/admin?module=abandoned-carts">تحديث</Link></div>
      {!rows.length?<div className={styles.empty}><strong>مفيش سلات متروكة حتى الآن</strong><p>هتظهر هنا السلات بعد مرور ساعتين من آخر نشاط.</p></div>:<div className={styles.scroll}><table className={styles.table}><thead><tr><th>العميل / السلة</th><th>القيمة</th><th>آخر نشاط</th><th>الحالة</th><th>عرض الاسترجاع</th></tr></thead><tbody>{rows.map(r=>{
        const items=JSON.parse(r.items) as {id:string;qty:number;name:{ar?:string;en?:string};price:number}[];
        return <tr key={r.id}><td><strong dir={r.email?"ltr":"rtl"}>{r.email||"زائر بدون إيميل"}</strong><details><summary>{items.reduce((s,i)=>s+i.qty,0)} قطعة · التفاصيل</summary><ul>{items.map(i=><li key={i.id}>{i.name.ar||i.name.en} × {i.qty}</li>)}</ul></details></td><td><b>{money(r.subtotal)}</b></td><td>{date(r.updated_at)}</td><td><span className={styles.badge} data-state={r.status}>{labels[r.status]||r.status}</span>{r.order_id&&<Link href={"/admin?module=orders&id="+encodeURIComponent(r.order_id)}>عرض الطلب</Link>}</td><td>{r.code?<><code dir="ltr">{r.code}</code><small>{r.sent_at?"أُرسل: "+date(r.sent_at):"لم يُرسل بعد"}</small>{r.expires_at&&<small>ينتهي: {date(r.expires_at)}</small>}</>:<small>{r.consent_at?"في انتظار الإرسال":"بدون موافقة على الرسائل"}</small>}{r.error_code&&<small>خطأ بالإرسال</small>}</td></tr>;
      })}</tbody></table></div>}
      <nav className={styles.pagination} aria-label="صفحات السلات">{page>1&&<Link className="button secondary" href={"/admin?module=abandoned-carts&page="+(page-1)}>السابق</Link>}<span>صفحة {page}</span>{page*50<Number(summary.total||0)&&<Link className="button secondary" href={"/admin?module=abandoned-carts&page="+(page+1)}>التالي</Link>}</nav>
    </section>
  </div>;
}
