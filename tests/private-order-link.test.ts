import test from "node:test";
import assert from "node:assert/strict";
import { privateOrderPath } from "../src/lib/private-order-link";
test("private order links reopen locally without redirecting outside MOPC",()=>{
  const path="/ar/order/confirmation/"+"a".repeat(64);
  const origin="https://mopc.store";
  assert.equal(privateOrderPath(origin+path,origin),path);
  assert.equal(privateOrderPath("https://www.mopc.store"+path,origin),path);
  assert.equal(privateOrderPath(path,origin),path);
  assert.equal(privateOrderPath("https://mopc.store"+path.replace("/ar/","/en/"),origin),path.replace("/ar/","/en/"));
  for (const bad of ["https://evil.test"+path,"https://mopc.store.evil.test"+path,"https://mopc.store@evil.test"+path,"//evil.test"+path,"javascript:alert(1)","/admin","/ar/order/confirmation/a",origin+path+"?x=y",origin+path+"#x","https://evil.test@www.mopc.store"+path]) assert.equal(privateOrderPath(bad,origin),null,bad);
});
