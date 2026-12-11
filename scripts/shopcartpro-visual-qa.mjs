import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.env.VISUAL_QA_BASE_URL || "http://127.0.0.1:3000";
await mkdir("reports/shopcartpro", { recursive:true });
const browser = await chromium.launch({headless:true, args:["--no-sandbox"]});
const results=[];
try {
  for (const [mode,viewport] of [
    ["desktop",{width:1440,height:900}],
    ["tablet",{width:820,height:1180}],
    ["mobile",{width:390,height:844}],
  ]) {
    for (const locale of ["ar","en"]) {
      const page=await browser.newPage({viewport,deviceScaleFactor:1});
      const errors=[];
      page.on("pageerror",error=>errors.push(error.message));
      const response=await page.goto(`${base}/${locale}`,{waitUntil:"domcontentloaded",timeout:60000});
      await page.waitForTimeout(1200);
      await page.screenshot({path:`reports/shopcartpro/${mode}-${locale}.png`,fullPage:true});
      const evaluation=await page.evaluate(()=>{
        const doc=document.documentElement;
        const h1=document.querySelector("h1");
        const cards=[...document.querySelectorAll("article")];
        const links=[...document.querySelectorAll("header a")];
        const visibleLinks=links.filter(el=>el.getBoundingClientRect().width>0);
        const invisible=visibleLinks.filter(el=>{
          const s=getComputedStyle(el);
          return s.visibility==="hidden"||s.opacity==="0"||s.color==="rgba(0, 0, 0, 0)";
        }).length;
        const overflowing=[...document.querySelectorAll("body *")].filter(el=>{
          const r=el.getBoundingClientRect();
          return r.width>0 && r.left < -24 || r.right>window.innerWidth+24;
        }).slice(0,12).map(el=>el.tagName.toLowerCase()+"."+(el.className?.toString().slice(0,40)||""));
        return {
          documentWidth:doc.scrollWidth,viewportWidth:window.innerWidth,
          heading:h1?.textContent?.trim()||"",
          headingHeight:h1?.getBoundingClientRect().height??0,
          cards:cards.length,
          visibleLinks:visibleLinks.length,
          invisibleLinks:invisible,
          overflow:overflowing,
        };
      });
      results.push({mode,locale,http:response?.status(),...evaluation,errors});
      await page.close();
    }
  }
} finally {await browser.close();}
console.log(JSON.stringify(results,null,2));
const failed=results.some(r=>r.http!==200||!r.heading||r.headingHeight<30||
 r.documentWidth>r.viewportWidth+14||r.invisibleLinks>0||r.errors.length>0);
if(failed) {
 console.error("Visual QA failed. Review screenshots and report.");
 process.exitCode=1;
}
