export type OrderEmailLocale = "ar" | "en";
export type OrderEmailData = {
  id: string; number: string; created: string; token: string;
  customer: { name: string; address: string };
  shipping: { governorate: string; name: string };
  items: { name: { ar?: string; en?: string }; manufacturer?: string; quantity: number; price: number }[];
  subtotal: number; discount: number; shippingAmount: number; total: number;
  paymentMethod: string; paymentStatus: string;
};
const origin = "https://mopc.store";
const escape = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const cash = (v: number) => (v / 100).toLocaleString("en-US", {minimumFractionDigits:2,maximumFractionDigits:2}) + " EGP";
const money = (v: number) => '<span dir="ltr" style="white-space:nowrap">'+cash(v)+'</span>';
const font = "Noto Kufi Arabic,Tahoma,Arial,sans-serif";
const table = (body: string, style = "") => '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="'+style+'">'+body+'</table>';
const row = (...cells: string[]) => "<tr>"+cells.join("")+"</tr>";
const cell = (body: string, style = "") => '<td style="'+style+'">'+body+'</td>';
export function renderOrderEmail(order: OrderEmailData, locale: OrderEmailLocale, admin = false) {
  const ar = locale === "ar";
  const t = (a: string, en: string) => ar ? a : en;
  const dir = ar ? "rtl" : "ltr", end = ar ? "left" : "right";
  const number = order.number.replace(/[\r\n]/g," ").slice(0,100);
  const subject = admin ? t("طلب جديد على MOPC | ","New MOPC order | ")+"#"+number : t("تم استلام طلبك ","Order received ")+"#"+number+" | MOPC";
  const eyebrow = admin ? t("إشعار طلب جديد","NEW ORDER") : t("تأكيد استلام الطلب","ORDER CONFIRMATION");
  const heading = admin ? t("وصلك طلب جديد","You have a new order") : t("تم استلام طلبك.","We've received your order.");
  const intro = admin ? t("تم تسجيل طلب جديد على المتجر. راجع تفاصيله وحالة الدفع من لوحة الإدارة.","A new order has been recorded. Review details and payment in the admin panel.") : t("شكرًا لاختيارك MOPC. استلمنا طلبك بنجاح، وتقدر تتابع حالته من الرابط الموجود في الإيميل.","Thank you for choosing MOPC. Your order has been received. You can track its status using the link below.");
  const names: Record<string,string> = {cod:t("الدفع عند الاستلام","Cash on delivery"),card:t("بطاقة بنكية / EasyKash","Bank card / EasyKash"),installments:t("التقسيط / EasyKash","Installments / EasyKash"),wallet:t("محفظة إلكترونية","Mobile wallet"),instapay:"InstaPay"};
  const statuses: Record<string,string> = {paid:t("تم تأكيد الدفع","Payment confirmed"),unpaid:order.paymentMethod==="cod"?t("الدفع عند الاستلام","Payment on delivery"):t("لم يتم تأكيد الدفع بعد","Payment not confirmed"),pending:t("لم يتم تأكيد الدفع بعد","Payment not confirmed"),failed:t("الدفع لم يكتمل","Payment incomplete"),refunded:t("تم رد المبلغ","Payment refunded"),partially_refunded:t("تم رد جزء من المبلغ","Partially refunded")};
  const method = names[order.paymentMethod] ?? t("طريقة الدفع قيد المراجعة","Payment method under review");
  const status = statuses[order.paymentStatus] ?? t("حالة الدفع قيد المراجعة","Payment status under review");
  const date = new Intl.DateTimeFormat(ar?"ar-EG":"en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"Africa/Cairo"}).format(new Date(order.created));
  if (!admin && !/^[0-9a-f]{64}$/i.test(order.token)) throw Error("Invalid order link");
  const link = admin ? origin+"/admin?module=orders&id="+encodeURIComponent(order.id) : origin+"/"+locale+"/order/confirmation/"+order.token;
  const detail = (k:string,v:string) => row(cell(k,"padding:8px 0;color:#6b727a;font-size:13px;line-height:1.6;"),cell(v,"padding:8px 0;text-align:"+end+";font-weight:bold;font-size:14px;color:#15202b;overflow-wrap:anywhere;"));
  const title = (s:string) => '<h2 style="font-size:17px;line-height:1.6;margin:0 0 6px;color:#142333">'+s+'</h2>';
  const items = order.items.map(i=>row(cell('<strong style="font-size:15px;color:#16212b">'+escape(i.name[locale]||i.name.en||i.name.ar)+'</strong><br><span style="font-size:13px;color:#6b727a;line-height:1.75">'+escape(i.manufacturer||"")+' · '+t("الكمية","Qty")+' '+i.quantity+'</span>',"padding:13px 0;border-bottom:1px solid #e8ebed;overflow-wrap:anywhere;"),cell(money(i.price*i.quantity),"padding:13px 0;border-bottom:1px solid #e8ebed;text-align:"+end+";font-weight:bold;font-size:15px;")));
  const totals = table(detail(t("إجمالي المنتجات","Subtotal"),money(order.subtotal))+detail(t("التوصيل","Delivery"),money(order.shippingAmount))+detail(t("الخصم","Discount"),money(-order.discount))+row(cell(t("الإجمالي","Total"),"padding:13px 0 4px;border-top:1px solid #ced5db;font-size:16px;font-weight:bold;"),cell(money(order.total),"padding:13px 0 4px;border-top:1px solid #ced5db;text-align:"+end+";font-size:20px;color:#142333;font-weight:bold;")));
  const address = title(admin?t("بيانات العميل والتوصيل","Customer & delivery"):t("عنوان التوصيل","Delivery address"))+table(detail(t("الاسم","Name"),escape(order.customer.name))+detail(t("المحافظة","Governorate"),escape(order.shipping.governorate))+detail(t("المنطقة","Area"),escape(order.shipping.name))+detail(t("العنوان","Address"),escape(order.customer.address)))+(admin?'<p style="margin:7px 0 0;color:#6b727a;font-size:13px;line-height:1.75">'+t("باقي بيانات التواصل متاحة في لوحة الإدارة.","Contact information is available in the admin panel.")+'</p>':"");
  const action = admin ? t("افتح الطلب في لوحة الإدارة","Open order in admin") : t("تابع طلبك","Track your order");
  const privacy = admin ? t("سيظهر آخر تحديث لحالة الدفع والطلب في الإدارة.","The admin panel shows the latest payment and order status.") : t("رابط المتابعة خاص بطلبك. احتفظ به ولا تشاركه مع الآخرين.","This is your private order link. Keep it safe and do not share it.");
  const support = admin ? t("MOPC · إشعارات الطلبات للإدارة","MOPC · Admin order notifications") : t("عندك استفسار عن طلبك؟ تواصل مع فريقنا من خلال الموقع.","Questions about your order? Contact our team through the website.");
  const css = [400,700].map((weight)=>'@font-face{font-family:"Noto Kufi Arabic";font-style:normal;font-weight:'+weight+';src:url("'+origin+'/fonts/noto-kufi-arabic-'+(weight===400?"regular":"bold")+'.woff2") format("woff2");}').join("");
  const paid = order.paymentStatus === "paid";
  const html = '<!DOCTYPE html><html lang="'+locale+'" dir="'+dir+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(subject)+'</title><style>'+css+'</style></head><body style="margin:0;padding:0;background:#f0f2f4;color:#142333;font-family:'+font+';font-size:14px;line-height:1.7;">'+
  table(row('<td align="center" style="padding:18px 10px;">'+table(row(cell(table(
  row('<td align="center" style="padding:16px 24px;border-bottom:3px solid #e74720"><img src="'+origin+'/images/mopc/email-logo.jpg" width="138" alt="MOPC Spare Parts" style="display:block;width:138px;max-width:100%;height:auto;border:0"></td>')+
  row(cell('<div style="color:#ff9f72;font-weight:bold;font-size:13px">'+eyebrow+'</div><h1 style="font-size:29px;line-height:1.45;margin:6px 0 8px;color:white">'+heading+'</h1><p style="margin:0 0 20px;color:#dce4ec;font-size:14px;line-height:1.8">'+intro+'</p><div style="border-top:1px solid #405060;padding-top:16px">'+table(row(cell('<span style="color:#a5b2bf;font-size:12px">'+t("رقم الطلب","Order number")+'</span><br><strong dir="ltr" style="font-size:19px;color:white">#'+escape(number)+'</strong>'),cell('<span style="color:#a5b2bf;font-size:12px">'+t("تاريخ الطلب","Order date")+'</span><br><strong style="color:white;font-size:14px">'+escape(date)+'</strong>',"text-align:"+end)))+'</div>',"background:#142333;padding:24px;color:white;"))+
  row(cell(table(row(cell('<strong>'+status+'</strong><br><span style="font-size:12px">'+method+'</span>',"padding:12px 15px;font-size:14px;color:"+(paid?"#166534":"#874622"))),"background:"+(paid?"#eefbf2":"#fff7ed")+";border:1px solid "+(paid?"#b9dfc6":"#f5dac3")+";border-radius:8px;"),"padding:20px 24px 0;"))+
  row(cell(title(t("المنتجات المطلوبة","Order items"))+table(items.join("")),"padding:20px 24px 3px;"))+
  row(cell(totals,"padding:8px 24px 0;"))+
  row(cell('<div style="border-top:1px solid #e3e6e8;padding-top:16px">'+address+'</div>',"padding:18px 24px 0;"))+
  row(cell(table(row('<td align="center" bgcolor="#c73514" style="border-radius:7px"><a href="'+escape(link)+'" style="display:block;padding:14px 20px;color:#fff;font-size:15px;font-weight:bold;text-decoration:none">'+action+(ar?" ←":" →")+'</a></td>')),"padding:20px 24px 7px;"))+
  row(cell(privacy,"padding:0 24px 20px;text-align:center;color:#6b727a;font-size:13px;line-height:1.75;"))+
  row(cell(support+'<br><a href="'+origin+'" dir="ltr" style="color:#142333;font-weight:bold;text-decoration:none">mopc.store</a>',"background:#f7f8f9;padding:18px 24px;text-align:center;border-top:1px solid #e5e8eb;color:#626c75;font-size:12px;"))
  ),"background:#fff;border-radius:10px;overflow:hidden;border:1px solid #e1e5e8;")),"max-width:620px;font-family:"+font+";")+'</td>'),"background:#f0f2f4;")+'</body></html>';
  const text = [heading,intro,"#"+number+" · "+date,status+" · "+method,...order.items.map(i=>(i.name[locale]||i.name.en||i.name.ar)+" · "+(i.manufacturer||"")+" × "+i.quantity+" · "+cash(i.price*i.quantity)),t("إجمالي المنتجات","Subtotal")+": "+cash(order.subtotal),t("التوصيل","Delivery")+": "+cash(order.shippingAmount),t("الخصم","Discount")+": "+cash(-order.discount),t("الإجمالي","Total")+": "+cash(order.total),order.customer.name,order.shipping.governorate+" · "+order.shipping.name,order.customer.address,action+": "+link,privacy,support,origin].join("\n\n");
  return {subject,html,text};
}
