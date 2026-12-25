// Run from client with node test/offline.browser.mjs. Uses a fresh Chrome profile.
import {spawn} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import {createServer} from "node:http";
import assert from "node:assert/strict";
export async function browserTest(test) {
const http = createServer((_,res)=>res.end("<!doctype html><title>Offline Test</title>"));
http.listen(0,"127.0.0.1");
await once(http,"listening");
const profile = mkdtempSync(join(tmpdir(),"mindcare-test-"));
const browser = spawn(process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless","--no-first-run","--disable-background-networking","--remote-debugging-port=0","--user-data-dir="+profile,
   "--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream","--autoplay-policy=no-user-gesture-required",
   "http://127.0.0.1:"+http.address().port],{windowsHide:true});
try {
  const port = await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error("Chrome unavailable")),15000);
    browser.stderr.on("data",chunk=>{
      const m=String(chunk).match(/DevTools listening on ws:..127.0.0.1:(\d+)/);
      if(m) {clearTimeout(timer);resolve(m[1]);}
    });
  });
  const pages=await (await fetch("http://127.0.0.1:"+port+"/json")).json();
  const ws=new WebSocket(pages.find(p=>p.type==="page").webSocketDebuggerUrl);
  await once(ws,"open");
  let id=0;
  function call(method,params={}) {
    return new Promise((resolve,reject)=>{
      const n=++id;
      const receive=e=>{
        const msg=JSON.parse(e.data);
        if(msg.id!==n)return;
        ws.removeEventListener("message",receive);
        if(msg.error)reject(Error(msg.error.message));
        else resolve(msg.result);
      };
      ws.addEventListener("message",receive);
      ws.send(JSON.stringify({method,id:n,params}));
    });
  }
  async function run(code) {
    const result=await call("Runtime.evaluate",{expression:"(async()=>{"+code+"})()",awaitPromise:true,returnByValue:true});
    if(result.exceptionDetails) throw Error(result.exceptionDetails.exception.description);
    return result.result.value;
  }
  const offline=flag=>call("Network.emulateNetworkConditions",{offline:flag,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await call("Network.enable");
  await call("Page.navigate",{url:"http://127.0.0.1:"+http.address().port});
  await new Promise(r=>setTimeout(r,500));
  let intercepting=false;
  const reload=async()=>{
    // Fulfill only the bundled shell on reload while the network stays offline.
    if(!intercepting){
      intercepting=true;
      await call("Fetch.enable",{patterns:[{resourceType:"Document"}]});
      ws.addEventListener("message",event=>{
        const message=JSON.parse(event.data);
        if(message.method==="Fetch.requestPaused") {
          void call("Fetch.fulfillRequest",{requestId:message.params.requestId,responseCode:200,
            responseHeaders:[{name:"Content-Type",value:"text/html"}],
            body:Buffer.from("<!doctype html><title>Offline reload</title>").toString("base64")});
        }
      });
    }
    await call("Page.reload");
    await new Promise(r=>setTimeout(r,500));
    assert.equal(await run("return document.title"),"Offline reload");
  };
  await test({run,offline,reload});
  ws.close();
} finally {
  browser.kill();
  if(browser.exitCode===null && !browser.signalCode)await once(browser,"exit");
  http.close();
  rmSync(profile,{recursive:true,force:true,maxRetries:5});
}
}
