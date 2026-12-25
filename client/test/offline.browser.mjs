import {browserTest} from "./offlineChrome.mjs";
import {build} from "vite";
import assert from "node:assert/strict";

const [bundle] = await build({configFile:false,logLevel:"error",build:{
  write:false,lib:{entry:"src/offlinePatient.js",formats:["es"]}
}});
const source = "data:text/javascript;base64,"+Buffer.from(bundle.output[0].code).toString("base64");
await browserTest(async ({run,offline,reload})=>{
  const init=`
    window.api=await import("${source}");
    window.login=id=>localStorage.setItem("mindset_ner_user",JSON.stringify({role:"patient",id,patientId:id}));
    login("one");
    window.item={_id:"r",hasImage:true,hasVoice:true,updatedAt:"v1"};
    window.scope="one:one";
  `;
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
  await reload();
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
});
