import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const browser=await chromium.launch({headless:true});
await mkdir("reports/reference-browser",{recursive:true});
const failures=[];
try {
for(const locale of ["ar","en"]){
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const check=async(name,fn)=>{try{await fn();console.log("PASS",locale,name)}catch(e){failures.push(locale+" "+name+": "+e.message);console.log("FAIL",locale,name,e.message)}};
 const go=async(path)=>{const r=await page.goto("https://mopc.store/"+locale+path,{waitUntil:"domcontentloaded",timeout:45000});assert.ok(r?.ok(),String(r?.status()));await page.locator("h1").first().waitFor({timeout:20000});};
 await check("home and bottom navigation",async()=>{await go("");await page.locator(".mopc-reference-nav").waitFor({state:"visible"});assert.equal(await page.locator(".mopc-reference-nav a[aria-current=page]").count(),1);await page.screenshot({path:"reports/reference-browser/"+locale+"-home.png"});});
 await check("menu bottom sheet",async()=>{const toggle=page.getByRole("button",{name:locale==="ar"?"فتح القائمة":"Open menu",exact:true});await toggle.click({timeout:7000});await page.locator("dialog[open]").waitFor({timeout:7000});await page.screenshot({path:"reports/reference-browser/"+locale+"-sheet.png"});await page.keyboard.press("Escape");await page.locator("dialog[open]").waitFor({state:"hidden"});});
 await check("catalog and cart counter",async()=>{await go("/catalog");const candidate=page.locator("article.scp-native-card, article.premium-product-card").filter({has:page.locator(".purchase-add:enabled")}).first(); const id=await candidate.locator(".purchase-add").getAttribute("data-productid"); assert.ok(id); const card=page.locator("article.scp-native-card, article.premium-product-card").filter({has:page.locator(`[data-productid="${id}"]`)}).first();await card.scrollIntoViewIfNeeded();await card.locator(".purchase-add").click();const counter=card.locator(".reference-cart-counter");await counter.waitFor();assert.equal(await counter.locator("output").innerText(),"1");await counter.locator("button").last().click();await page.waitForFunction(()=>[...document.querySelectorAll(".reference-cart-counter output")].some(e=>e.textContent==="2"));await page.screenshot({path:"reports/reference-browser/"+locale+"-counter.png"});await page.locator(".mopc-reference-nav a[href='/"+locale+"/cart']").click();await page.waitForURL("**/"+locale+"/cart");assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem("cart")||"[]").some(x=>x.qty===2)));await go("/catalog");const count=page.locator(".reference-cart-counter").first();await count.locator("button").first().click();await count.locator("button").first().click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("cart")||"[]").length),0);});
 for(const width of [320,390,768,1440]){await check("catalog overflow "+width,async()=>{await page.setViewportSize({width,height:900});await go("/catalog");assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:"reports/reference-browser/"+locale+"-catalog-"+width+".png"});});}
 await check("desktop home category layout",async()=>{await page.setViewportSize({width:1440,height:900});await go("");const grid=page.locator(".reference-desktop-category-grid");await grid.waitFor();assert.equal(await grid.evaluate(e=>getComputedStyle(e).display),"grid");assert.ok(await grid.evaluate(e=>e.scrollWidth<=e.clientWidth+1));const tiles=grid.locator(".reference-desktop-category-tile");assert.ok(await tiles.count()>0);await page.screenshot({path:"reports/reference-browser/"+locale+"-desktop-home.png"});});
 await check("checkout route",async()=>{await go("/checkout");assert.equal(await page.locator(".mopc-reference-nav").count(),0);});
 await check("browser errors",async()=>assert.deepEqual(errors,[]));
 await context.close();
}
}finally{await browser.close()}
console.log(JSON.stringify({failures}));if(failures.length)process.exitCode=1;
