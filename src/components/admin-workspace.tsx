"use client";
import {useEffect,useRef,useState} from "react";
import type {LucideIcon} from "lucide-react";
import Link from "next/link";
import {
  LayoutDashboard, Package, Layers, Megaphone, Users, Car, ShoppingBag,
  CreditCard, Boxes, ClipboardList, MessageSquare, Inbox, Truck, Ticket,
  FileText, BarChart3, Search, Settings, Palette, GalleryHorizontalEnd,
  ArrowUpRight, Plus, Menu, X, LogOut, ChevronDown, Sun, Moon, ChevronLeft,
} from "lucide-react";
import {BrandLogo} from "./brand-logo";
import {ApiForm} from "./forms";
import styles from "./admin-workspace.module.css";

const navigation: {id:string; title:string; items:[string,string,LucideIcon][]}[]=[
  {id:"daily",title:"العمليات اليومية",items:[
    ["overview","الرئيسية",LayoutDashboard],["orders","الطلبات",ShoppingBag],["payments","المدفوعات",CreditCard],
    ["messages","الرسائل",Inbox],["inquiries","استفسارات القطع",MessageSquare],["customers","العملاء",Users],
  ]},
  {id:"catalog",title:"المنتجات والمخزون",items:[
    ["products","المنتجات",Package],["inventory","المخزون",Boxes],["vehicles","السيارات والتوافق",Car],["recommendations","المنتجات المرتبطة",Layers],
  ]},
  {id:"marketing",title:"المتجر والتسويق",items:[
    ["promotions","الكوبونات",Ticket],["abandoned-carts","السلات المتروكة",ShoppingBag],["campaigns","الحملات",Megaphone],["hero-slideshow","صور الواجهة",GalleryHorizontalEnd],["branding","الهوية والصور",Palette],["cms","الصفحات والسياسات",FileText],
  ]},
  {id:"insights",title:"التقارير",items:[
    ["reports","المبيعات",BarChart3],["analytics","إحصاءات الزوار",BarChart3],["seo","محركات البحث",Search],["audit","سجل العمليات",ClipboardList],
  ]},
  {id:"settings",title:"الإعدادات",items:[["shipping","الشحن",Truck],["settings","إعدادات المتجر",Settings]]},
];
type Theme="light"|"dark";
function useAdminTheme(){
  const [theme,setTheme]=useState<Theme>("light");
  useEffect(()=>{
    const media=matchMedia("(prefers-color-scheme: dark)");
    const read=()=>{let saved:string|null=null;try{saved=localStorage.getItem("mopc-admin-theme");}catch{}setTheme(saved==="dark"||saved==="light"?saved:media.matches?"dark":"light");};
    read();media.addEventListener("change",read);return()=>media.removeEventListener("change",read);
  },[]);
  return {theme,toggle:()=>setTheme(current=>{const next=current==="dark"?"light":"dark";try{localStorage.setItem("mopc-admin-theme",next);}catch{}return next;})};
}
export function AdminSignIn({children}:{children:React.ReactNode}){
  const {theme,toggle}=useAdminTheme();
  return <main className={`mopc-admin ${styles.workspace} ${styles.signIn}`} data-admin-theme={theme} lang="ar" dir="rtl">
    <div className={styles.loginTop}><Link href="/ar" className={styles.brand}><BrandLogo className={styles.brandLogo}/></Link><button type="button" className={styles.iconButton} onClick={toggle} aria-label="تبديل الوضع الليلي">{theme==="dark"?<Sun size={20}/>:<Moon size={20}/>}</button></div>
    <section className={styles.signInForm}>{children}</section>
  </main>;
}
export function AdminWorkspace({module,email,children}:{module:string;email:string;children:React.ReactNode}){
  const {theme,toggle}=useAdminTheme();
  const [open,setOpen]=useState(false),[query,setQuery]=useState("");
  const [expanded,setExpanded]=useState<Record<string,boolean>>({daily:true});
  const sidebar=useRef<HTMLElement>(null),menuButton=useRef<HTMLButtonElement>(null);
  const needle=query.trim().toLowerCase(), group=navigation.find(g=>g.items.some(([key])=>key===module));
  const title=module==="overview"?"لوحة التحكم":group?.items.find(([key])=>key===module)?.[1]??"الإدارة";
  useEffect(()=>{setExpanded({daily:true,[group?.id??"daily"]:true});setOpen(false);},[module,group?.id]);
  useEffect(()=>{
    if(!open)return;
    const previous=document.body.style.overflow;document.body.style.overflow="hidden";
    const focusable=()=>Array.from(sidebar.current?.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not(:disabled)")??[]).filter(e=>e.getClientRects().length);
    focusable()[0]?.focus();
    const close=()=>{setOpen(false);menuButton.current?.focus();};
    const key=(e:KeyboardEvent)=>{
      if(e.key==="Escape"){e.preventDefault();close();}
      if(e.key==="Tab"){const nodes=focusable(),first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}
    };
    document.addEventListener("keydown",key);
    return()=>{document.body.style.overflow=previous;document.removeEventListener("keydown",key);};
  },[open]);
  const groups=navigation.map(g=>({...g,items:g.items.filter(([key,label])=>!needle||label.includes(needle)||key.includes(needle)||g.title.includes(needle))})).filter(g=>g.items.length);
  return <main className={`mopc-admin ${styles.workspace}`} data-admin-theme={theme} data-admin-module={module} lang="ar" dir="rtl">
    {open&&<button className={styles.backdrop} aria-label="إغلاق القائمة" onClick={()=>{setOpen(false);menuButton.current?.focus();}}/>}
    <aside ref={sidebar} id="admin-navigation" className={`${styles.sidebar} ${open?styles.open:""}`} aria-label="القائمة الرئيسية">
      <div className={styles.sidebarTop}><Link className={styles.brand} href="/admin"><BrandLogo className={styles.brandLogo}/><span>إدارة المتجر</span></Link><button type="button" className={styles.closeNav} aria-label="إغلاق القائمة" onClick={()=>{setOpen(false);menuButton.current?.focus();}}><X size={21}/></button></div>
      <label className={styles.navSearch}><Search size={17}/><input type="search" aria-label="ابحث في أقسام الإدارة" placeholder="ابحث عن قسم" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <nav aria-label="أقسام الإدارة">
        {groups.map(g=>{const visible=Boolean(needle)||expanded[g.id]!==false&&(expanded[g.id]||group?.id===g.id);return <section className={styles.navGroup} key={g.id}>
          <button type="button" className={styles.groupToggle} aria-expanded={!!visible} aria-controls={`admin-group-${g.id}`} onClick={()=>setExpanded(previous=>({...previous,[g.id]:!visible}))}><span>{g.title}</span><ChevronDown size={15} className={visible?styles.chevronOpen:""}/></button>
          <div id={`admin-group-${g.id}`} hidden={!visible}>{g.items.map(([key,label,Icon])=><Link key={key} href={`/admin?module=${key}`} aria-current={module===key?"page":undefined} onClick={()=>{setOpen(false);setQuery("");}}><Icon size={19} strokeWidth={1.55}/><span>{label}</span></Link>)}</div>
        </section>})}
        {!groups.length&&<p className={styles.noMatches} role="status">مفيش قسم بالاسم ده.</p>}
      </nav>
      <div className={styles.profile}><span className={styles.avatar}>{email.charAt(0).toUpperCase()}</span><div><strong>مدير المتجر</strong><small title={email}>{email}</small></div></div>
      <div className={styles.logout}><LogOut size={17}/><ApiForm action="logout" label="تسجيل الخروج"/></div>
    </aside>
    <div className={styles.body}>
      <header className={styles.topbar}>
        <div className={styles.topbarStart}><button ref={menuButton} className={`${styles.iconButton} ${styles.menu}`} type="button" aria-label="فتح القائمة" aria-expanded={open} aria-controls="admin-navigation" onClick={()=>setOpen(!open)}><Menu size={22}/></button><span className={styles.breadcrumb}>الإدارة <ChevronLeft size={14}/> {group?.title??"المتجر"} {module!=="overview"&&<><ChevronLeft size={14}/><strong>{title}</strong></>}</span></div>
        <div className={styles.topbarEnd}><button type="button" className={styles.iconButton} aria-label="تبديل الوضع الليلي" aria-pressed={theme==="dark"} onClick={toggle}>{theme==="dark"?<Sun size={19}/>:<Moon size={19}/>}</button><Link className={styles.storeLink} href="/ar" target="_blank" rel="noopener noreferrer">عرض المتجر <ArrowUpRight size={16}/></Link></div>
      </header>
      <div className={styles.content}>
        <div className={styles.heading}><div><h1>{title}</h1>{module==="overview"&&<p>نظرة سريعة على شغل المتجر</p>}</div>{module==="overview"?<Link className={styles.newProduct} href="/admin?module=products&view=edit"><Plus size={19}/>إضافة منتج</Link>:null}</div>
        <div className={styles.module}>{children}</div>
      </div>
    </div>
  </main>;
}

