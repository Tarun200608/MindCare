// Run from client with node test/offline.browser.mjs. Uses a fresh Chrome profile.
import {spawn} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import {createServer} from "node:http";
import {build} from "vite";
import assert from "node:assert/strict";

const [bundle] = await build({configFile:false,logLevel:"error",build:{
  write:false,lib:{entry:"src/offlinePatient.js",formats:["es"]}
}});
const source = "data:text/javascript;base64,"+Buffer.from(bundle.output[0].code).toString("base64");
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
  const init=`
    window.api=await import("${source}");
    window.login=id=>localStorage.setItem("mindset_ner_user",JSON.stringify({role:"patient",id,patientId:id}));
    login("one");
    window.item={_id:"r",hasImage:true,hasVoice:true,updatedAt:"v1"};
    window.scope="one:one";
  `;
  const offline=flag=>call("Network.emulateNetworkConditions",{offline:flag,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await call("Network.enable");
  await call("Page.navigate",{url:"http://127.0.0.1:"+http.address().port});
  await new Promise(r=>setTimeout(r,500));
  await run(init+`
    window.fetch=async path=>new Response(new Blob([path.split("/").pop()]));
    await api.cacheSchedule(scope,[item]);
  `);
  await offline(true);
  assert.equal(await run("return navigator.onLine"),false);
  const saved=await run(`
    window.fetch=()=>{throw Error("offline")};
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    const recorder=new MediaRecorder(stream);
    const audio=new Promise(resolve=>recorder.ondataavailable=e=>resolve(e.data));
    recorder.start();await new Promise(r=>setTimeout(r,600));recorder.stop();
    const blob=await audio;
    stream.getTracks().forEach(t=>t.stop());
    const body=new FormData();
    body.append("audio",blob);body.append("seconds","1");body.append("title","private test");
    const note=await api.noteApi("","POST",body);
    const discard=await api.noteApi("","POST",body);
    await api.noteApi("/"+discard._id,"DELETE");
    await api.completeReminder(item,"2026-12-24","r-date");
    await api.completeReminder(item,"2026-12-24","r-date");
    login("two");
    return [note._id,blob.size,(await api.noteApi()).notes.length,await api.cachedSchedule() || null];
  `);
  assert.ok(saved[1]>0);
  assert.deepEqual(saved.slice(2),[0,null]);
  // Fulfill only the bundled shell on reload while the network stays offline.
  await call("Fetch.enable",{patterns:[{resourceType:"Document"}]});
  ws.addEventListener("message",event=>{
    const message=JSON.parse(event.data);
    if(message.method==="Fetch.requestPaused") {
      void call("Fetch.fulfillRequest",{requestId:message.params.requestId,responseCode:200,
        responseHeaders:[{name:"Content-Type",value:"text/html"}],
        body:Buffer.from("<!doctype html><title>Offline reload</title>").toString("base64")});
    }
  });
  await call("Page.reload");
  await new Promise(r=>setTimeout(r,500));
  assert.equal(await run("return document.title"),"Offline reload");
  const restored=await run(init+`
    const [note]=(await api.noteApi()).notes;
    const blob=await api.noteApi("/"+note._id+"/audio");
    const player=new Audio(URL.createObjectURL(blob));
    await player.play();player.pause();
    return [note._id,blob.size,(await api.cachedSchedule())[0]._id,
      await (await api.attachment(item,"image")).text(),await (await api.attachment(item,"voice")).text(),
      await api.doneKeys(scope),navigator.onLine];
  `);
  assert.deepEqual(restored,[saved[0],saved[1],"r","image","voice",["r-date"],false]);
  await offline(false);
  const synced=await run(`
    const creates=[],done=[],deleted=[];
    window.fetch=async (url,{body,method})=>{
      if(url.endsWith("/complete"))done.push(JSON.parse(body).occurrence);
      if(method==="DELETE"){deleted.push(url);return new Response(null,{status:404});}
      if(body instanceof FormData){
        creates.push(body.get("clientId"));
        if(creates.length===1)throw Error("lost acknowledgement");
        return Response.json({_id:creates.at(-1)});
      }
      return Response.json({});
    };
    await api.syncPatient();await api.syncPatient();await api.syncPatient();
    return [creates,done,deleted.length];
  `);
  assert.deepEqual(synced,[[saved[0],saved[0]],["2026-12-24"],1]);
  console.log("PASS offline recording, playback, delete, account isolation, reload, attachments, completion and retry");
  ws.close();
} finally {
  browser.kill();
  if(browser.exitCode===null && !browser.signalCode)await once(browser,"exit");
  http.close();
  rmSync(profile,{recursive:true,force:true,maxRetries:5});
}
