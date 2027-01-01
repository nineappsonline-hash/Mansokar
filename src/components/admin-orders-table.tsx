"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {ArrowUpLeft,Package,ReceiptText} from "lucide-react";
type Item={product_id:string|null;vehicle_config_id:string|null;snapshot:{name?:{ar?:string;en?:string};sku?:string;price?:number};quantity:number};
export type OrderRow={id:string;order_number:string;customer:{name?:string;phone?:string};status:string;payment_status:string;payment_method:string|null;total:number;shipping:{governorate?:string;name?:string;service_type?:string};created_at:string;order_items:Item[];carrier:string|null;tracking_number:string|null;staff_notes:string|null};
type Transfer={id:string;order_id:string;method:string;amount:number;status:string;proof_path:string|null};
const statuses:Record<string,string>={pending_confirmation:"بانتظار التأكيد",confirmed:"تم التأكيد",processing:"جاري التجهيز",shipped:"تم الشحن",delivered:"تم التسليم",cancelled:"ملغي",returned:"مرتجع"};
const payments:Record<string,string>={unpaid:"غير مدفوع",pending:"بانتظار الدفع",paid:"مدفوع",failed:"فشل الدفع",refunded:"مسترد",partially_refunded:"مسترد جزئيًا"};
const methods:Record<string,string>={cod:"عند الاستلام",card:"بطاقة",installments:"تقسيط",instapay:"InstaPay",wallet:"محفظة"};
const next:Record<string,string[]>={pending_confirmation:["confirmed","cancelled"],confirmed:["processing","cancelled"],processing:["shipped","cancelled"],shipped:["delivered"],delivered:["returned"],cancelled:[],returned:[]};
export function AdminOrdersTable({orders,photos,vehicles,compatibilities,transfers}:{orders:OrderRow[];photos:Record<string,string>;vehicles:Record<string,{brand:string;model:string;year:number}>;compatibilities:Record<string,string[]>;transfers:Transfer[]}){
  const router=useRouter();const [busy,setBusy]=useState<string|null>(null),[error,setError]=useState<string|null>(null),[reconcile,setReconcile]=useState<string|null>(null),[reference,setReference]=useState(""),[note,setNote]=useState("");
  async function act(action:string,body:Record<string,unknown>,key:string,question:string){
    if(busy||!window.confirm(question))return;
    setBusy(key);setError(null);
    try{const response=await fetch("/api/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,ui_locale:"ar",locale:"ar"})});const result=await response.json();if(!response.ok)throw new Error(result.error||"تعذر تحديث الطلب");router.refresh();}
    catch(e){setError(e instanceof Error?e.message:"تعذر تنفيذ العملية");}finally{setBusy(null);}
  }
  return <div className="admin-order-list-v2" dir="rtl">
    {error&&<p role="alert" className="form-feedback-error">{error}</p>}
    <div className="admin-order-table-wrap"><table className="mopc-orders-table admin-simplified-orders">
      <thead><tr><th>الطلب</th><th>المنتجات</th><th>الحالة</th><th>الدفع</th><th>الإجمالي</th><th aria-label="التفاصيل"/></tr></thead>
      <tbody>{orders.map(o=>{
        const first=o.order_items?.[0],vehicle=first?.vehicle_config_id?vehicles[first.vehicle_config_id]:null,compat=first?.product_id?compatibilities[first.product_id]:undefined;
        const transfer=transfers.find(t=>t.order_id===o.id&&t.status==="pending");
        const canCod=o.payment_method==="cod"&&o.status==="delivered"&&o.payment_status!=="paid";
        return <tr key={o.id}>
          <td data-label="الطلب"><Link className="admin-order-number" href={`/admin?module=orders&id=${o.id}`} dir="ltr">{o.order_number}</Link><span>{o.customer?.name||"عميل"}</span><small dir="ltr">{o.customer?.phone}</small><small>{new Date(o.created_at).toLocaleDateString("ar-EG")}</small><small>{o.shipping?.governorate} · {o.shipping?.service_type==="express"?"سريع":o.shipping?.service_type==="standard"?"عادي":o.shipping?.service_type||o.shipping?.name||"عادي"}</small></td>
          <td data-label="المنتجات"><div className="admin-order-product-v2"><div className="admin-order-thumb"><Package size={17}/>{first?.product_id&&photos[first.product_id]&&<img src={photos[first.product_id]} alt="" onError={e=>{e.currentTarget.style.display="none"}}/>}</div><div><strong>{first?.snapshot?.name?.ar||first?.snapshot?.name?.en||"منتج"}</strong><small>{first?.quantity??0} قطعة {o.order_items?.length>1&&` · +${o.order_items.length-1} منتجات`}</small><small>{vehicle?`${vehicle.brand} · ${vehicle.model} · ${vehicle.year}`:compat?.length?`توافق مسجل (العربية غير محددة): ${compat[0]}`:"العربية غير محددة"}</small></div></div></td>
          <td data-label="الحالة"><select aria-label={`حالة الطلب ${o.order_number}`} disabled={!!busy||!(next[o.status]?.length)} value={o.status} onChange={e=>act("admin-order",{id:o.id,status:e.target.value,carrier:o.carrier||"",tracking_number:o.tracking_number||"",staff_notes:o.staff_notes||""},o.id,"تأكيد تغيير حالة الطلب؟")}>{[o.status,...(next[o.status]||[])].map(s=><option key={s} value={s}>{statuses[s]||s}</option>)}</select></td>
          <td data-label="الدفع"><span className={`admin-state-pill ${o.payment_status==="paid"?"is-positive":""}`}>{payments[o.payment_status]||o.payment_status}</span><small>{methods[o.payment_method||""]||o.payment_method||"غير محدد"}</small>
            {transfer&&<details className="admin-inline-actions"><summary>مراجعة التحويل</summary>{transfer.proof_path&&<a href={`/api/payment-proof?id=${transfer.id}`} target="_blank" rel="noreferrer"><ReceiptText size={15}/> الإيصال</a>}<button disabled={!!busy} onClick={()=>act("admin-verify-transfer",{id:transfer.id,status:"verified"},o.id,"هل تحققت من وصول المبلغ بالكامل إلى حساب المتجر؟")}>تأكيد الدفع</button><button disabled={!!busy} onClick={()=>act("admin-verify-transfer",{id:transfer.id,status:"rejected"},o.id,"رفض إثبات التحويل؟")}>رفض</button></details>}
            {o.payment_status!=="paid"&&o.payment_method==="card"&&<button className="admin-text-button" onClick={()=>{setReconcile(reconcile===o.id?null:o.id);setReference("");setNote("");}}>مراجعة الدفع</button>}
            {reconcile===o.id&&<div className="admin-inline-actions"><input aria-label="مرجع العملية" placeholder="مرجع العملية" value={reference} onChange={e=>setReference(e.target.value)}/><textarea aria-label="سبب الاعتماد" placeholder="دليل وصول المبلغ" value={note} onChange={e=>setNote(e.target.value)}/><button disabled={!!busy||reference.trim().length<6||note.trim().length<12} onClick={()=>act("admin-payment-reconcile",{id:o.id,reference,note},o.id,"تأكيد استلام المبلغ من مزود الدفع بعد التحقق الخارجي؟")}>اعتماد بعد التحقق</button></div>}
            {canCod&&<button className="admin-text-button" disabled={!!busy} onClick={()=>act("admin-collect-cod",{id:o.id},o.id,"هل تم تحصيل المبلغ نقدًا بالفعل؟")}>تأكيد التحصيل</button>}
          </td>
          <td data-label="الإجمالي" className="admin-order-total">{(Number(o.total)/100).toLocaleString("en-EG",{maximumFractionDigits:2})} ج.م</td>
          <td className="admin-order-open"><Link href={`/admin?module=orders&id=${o.id}`} aria-label={`عرض الطلب ${o.order_number}`}><ArrowUpLeft size={18}/><span>عرض</span></Link></td>
        </tr>;
      })}</tbody>
    </table></div>
  </div>
}
