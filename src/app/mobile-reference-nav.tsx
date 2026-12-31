"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingBag, Heart, UserRound } from "lucide-react";
export default function MobileReferenceNav() {
 const pathname = usePathname() || "";
 const locale = pathname.split("/")[1];
 if (!["ar","en"].includes(locale) || /^\/(ar|en)\/(checkout|order|products)(\/|$)/.test(pathname)) return null;
 const ar = locale === "ar";
 const items = [
  { path: "", label: ar ? "الرئيسية" : "Home", Icon: Home },
  { path: "/favorites", label: ar ? "المفضلة" : "Favorites", Icon: Heart },
  { path: "/cart", label: ar ? "السلة" : "Cart", Icon: ShoppingBag },
  { path: "/account", label: ar ? "حسابي" : "Account", Icon: UserRound }
 ];
 return <nav className="mopc-reference-nav" aria-label={ar ? "التنقل الرئيسي" : "Main navigation"}>{items.map(({path,label,Icon}) => {
 const href = "/" + locale + path;
 const active = path ? pathname === href || pathname.startsWith(href+"/") : pathname === href;
 return <Link key={href} href={href} aria-label={label} aria-current={active ? "page" : undefined} className={active ? "is-current" : ""}><span><Icon size={22} strokeWidth={1.8}/></span><small>{label}</small></Link>;
 })}</nav>;
}
