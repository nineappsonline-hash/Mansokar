import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import {
  type D1Database,
  type D1Statement,
  type Value,
} from "../src/lib/native/d1";
import {
  saveOrderFeedback,
  storedOrderFeedback,
} from "../src/lib/native/order-feedback";

test("a guest can privately copy their order link, reopen after delivery and submit feedback once", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON");
  for (const file of [
    "0001_schema.sql",
    "0002_runtime.sql",
    "0003_order_feedback.sql",
  ])
    db.exec(readFileSync("cloudflare-native/" + file, "utf8"));
  const prepare = (query: string, args: Value[] = []): D1Statement => {
    const stmt = db.prepare(query);
    return {
      bind: (...v) => prepare(query, v),
      all: async () => ({
        success: true,
        results: stmt.all(...(args as any[])) as any,
      }),
      first: async () => (stmt.get(...(args as any[])) as any) ?? null,
      run: async () => ({
        success: true,
        meta: { changes: Number(stmt.run(...(args as any[])).changes) },
      }),
    };
  };
  const d1 = {
    prepare,
    batch: async () => {
      throw Error("unexpected");
    },
  } as D1Database;
  const token = "a".repeat(64);
  db.prepare(
    "INSERT INTO orders(id,public_token,idempotency_key,request_hash,customer,shipping,subtotal,discount,shipping_amount,total,demo,status,order_number) VALUES(?,?,?,?,?, '{}',1,0,0,1,0,'shipped','GUEST-RETURN')",
  ).run(
    "guest",
    token,
    "guest",
    "fixture",
    JSON.stringify({ name: "Guest", phone: "01000000000" }),
  );
  // Exercise the production confirmation and feedback components in an isolated
  // browser entry point. Only the surrounding request/DB adapter is a fixture.
  const bundle = await build({
    stdin: {
      contents: `
      import React from "react";
      import { createRoot } from "react-dom/client";
      import { OrderConfirmation } from "./src/components/order-confirmation";
      import { OrderFeedback } from "./src/components/order-feedback";
      const { locale, order, eligible, submitted, token } = window.fixture;
      createRoot(document.getElementById("root")).render(
        <OrderConfirmation locale={locale} order={order} items={[]}>
          <p>{order.status}</p>
          {eligible && <OrderFeedback locale={locale} token={token} submitted={submitted}/>}
        </OrderConfirmation>
      );`,
      resolveDir: process.cwd(),
      loader: "tsx",
    },
    bundle: true,
    write: false,
    jsx: "automatic",
    platform: "browser",
    format: "iife",
    outfile: "fixture.js",
    plugins: [
      {
        name: "fixture-next-link",
        setup(b) {
          b.onResolve({ filter: /^next\/link$/ }, () => ({
            path: "fixture-next-link",
            namespace: "fixture",
          }));
          b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
            contents:
              'import React from "react"; export default function Link(props) { return React.createElement("a", props); }',
            loader: "js",
            resolveDir: process.cwd(),
          }));
        },
      },
    ],
  });
  const js = bundle.outputFiles.find((f) => f.path.endsWith(".js"))!.text;
  const css = bundle.outputFiles.find((f) => f.path.endsWith(".css"))!.text;
  const requests: string[] = [];
  const server = createServer(async (req, res) => {
    const url = new URL(req.url!, "http://localhost");
    requests.push(url.pathname);
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "private, no-store");
    if (url.pathname === "/fixture.js") {
      res.setHeader("Content-Type", "text/javascript");
      res.end(js);
      return;
    }
    if (url.pathname === "/fixture.css") {
      res.setHeader("Content-Type", "text/css");
      res.end(css);
      return;
    }
    if (url.pathname === "/api/order-feedback" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const result = await saveOrderFeedback(d1, JSON.parse(body));
      res.statusCode = result === "ineligible" ? 403 : 200;
      res.end("{}");
      return;
    }
    const match = url.pathname.match(
      /^\/(ar|en)\/order\/confirmation\/([a-f0-9]{64})$/,
    );
    const order =
      match &&
      db
        .prepare(
          "SELECT status,order_number,subtotal,total,discount,shipping_amount,demo,carrier,tracking_number,id FROM orders WHERE public_token=?",
        )
        .get(match[2]);
    if (!order) {
      res.statusCode = 404;
      res.end();
      return;
    }
    const eligible = order.status === "delivered" && !order.demo;
    const submitted =
      eligible && !!(await storedOrderFeedback(d1, String(order.id)));
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(
      `<!doctype html><html lang="${match![1]}"><head><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script>window.fixture=${JSON.stringify({ locale: match![1], token: match![2], order, eligible, submitted })}</script><script src="/fixture.js"></script></body></html>`,
    );
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin =
    "http://127.0.0.1:" + (server.address() as { port: number }).port;
  const link = origin + "/en/order/confirmation/" + token;
  let browser;
  try {
    browser = await chromium.launch(
      process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] }
        : {},
    );
    const context = await browser.newContext({
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await context.newPage();
    await page.goto(link + "?unrelated=1#initial");
    await page.getByRole("button", { name: "Copy private order link" }).click();
    await page.getByText("Link copied. Save it somewhere private.").waitFor();
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      link,
    );
    assert.equal(
      await page.getByRole("heading", { name: "Rate your experience" }).count(),
      0,
    );
    assert.equal(
      await saveOrderFeedback(d1, { token, rating: 5, comment: "" }),
      "ineligible",
    );
    assert.equal(requests.filter((r) => r.startsWith("/api/")).length, 0);
    // A new browser context simulates reopening the saved bookmark on another
    // day/device, without login, local storage, or an email.
    await context.close();
    db.prepare("UPDATE orders SET status='delivered' WHERE id='guest'").run();
    const returnContext = await browser.newContext({
      viewport: { width: 375, height: 812 },
    });
    const returned = await returnContext.newPage();
    await returned.goto(link);
    await returned
      .getByRole("heading", { name: "Rate your experience" })
      .waitFor();
    await returned.getByRole("radio", { name: "5 ★" }).check();
    await returned.getByRole("button", { name: "Send feedback" }).click();
    await returned
      .getByText("Thank you. Your feedback has been received by MOPC.")
      .waitFor();
    await returned.reload();
    await returned
      .getByText("Thank you. Your feedback has been received by MOPC.")
      .waitFor();
    assert.equal(
      await saveOrderFeedback(d1, { token, rating: 1, comment: "duplicate" }),
      "already",
    );
    assert.equal(
      db.prepare("SELECT COUNT(*) AS n, rating FROM order_feedback").get()?.n,
      1,
    );
    assert.equal(
      db.prepare("SELECT rating FROM order_feedback").get()?.rating,
      5,
    );
    // Arabic clipboard-denied fallback stays local, focuses and selects text.
    await returned.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error("denied")) },
      }),
    );
    const arLink = origin + "/ar/order/confirmation/" + token;
    await returned.goto(arLink);
    await returned
      .getByRole("button", { name: "نسخ رابط الطلب الخاص" })
      .click();
    await returned.getByText("انسخ الرابط يدويًا من الخانة بالأسفل.").waitFor();
    const input = returned.getByRole("textbox", {
      name: "رابط الطلب الخاص للنسخ اليدوي",
    });
    assert.equal(await input.inputValue(), arLink);
    assert.equal(
      await input.evaluate(
        (el: HTMLInputElement) =>
          document.activeElement === el &&
          el.selectionStart === 0 &&
          el.selectionEnd === el.value.length,
      ),
      true,
    );
    assert.equal(
      await returned.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    assert.equal(
      requests.filter(
        (r) => r.startsWith("/api/") && r !== "/api/order-feedback",
      ).length,
      0,
    );
    assert.equal(
      (
        await returned.goto(origin + "/en/order/confirmation/" + "b".repeat(64))
      )?.status(),
      404,
    );
    await returnContext.close();
  } finally {
    await browser?.close();
    server.close();
    db.close();
  }
});
