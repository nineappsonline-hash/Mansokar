import { processAbandonedCarts, type RecoveryEnv } from "../src/lib/native/abandoned-carts";
export default {
  async scheduled(_controller:unknown,env:RecoveryEnv){
    const result=await processAbandonedCarts(env);
    console.log("MOPC cart recovery",result);
  },
  fetch(){return new Response("Not found",{status:404});}
};
