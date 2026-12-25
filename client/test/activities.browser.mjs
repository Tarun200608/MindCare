import {browserTest} from "./offlineChrome.mjs";
import {build} from "vite";
import assert from "node:assert/strict";

const [bundle]=await build({logLevel:"error",define:{"process.env.NODE_ENV":JSON.stringify("production")},build:{write:false,lib:{
  entry:"test/activityFixture.jsx",name:"Mind",formats:["iife"]
}}});
const source=bundle.output.find(file=>file.type==="chunk").code;
const init=`
  window.Mind=Function(${JSON.stringify(source+";return Mind")})();
  window.login=id=>localStorage.setItem("mindset_ner_user",JSON.stringify({id,patientId:id,role:"patient"}));
  localStorage.setItem("mindset_ner_token","fixture");
  login("one");
  window.blocked=0;
  window.fetch=async (url,options)=>{
    if(!navigator.onLine){blocked++;throw Error("Offline API request");}
    const path=new URL(url).pathname;
    const route=path.split("/").at(-1);
    const key=new URL(url).searchParams.get("kind");
    if(route==="one")return Response.json(path.includes("reminders")?{reminders:[]}:
      {people:[{_id:"p",name:"Sample",relationship:"Friend",updatedAt:"v1",nameAudio:{mimeType:"audio/wav"}}]});
    if(route==="settings")return Response.json({settings:{difficulty:1,recognitionEnabled:true}});
    if(route==="content")return Response.json({items:window.removed?[]:[{_id:key,title:key+" title",description:"sample",
      hasAudio:key==="music",hasPhoto:true,updatedAt:window.rev||"v1"}]});
    if(route==="recall")return Response.json({items:["kitchen","objects"].map(kind=>({_id:kind,kind,
      picture:"picture1",name:["Sample","Sample","Sample"],category:0,purpose:["Use","Use","Use"],
      steps:[{picture:"picture2",audio:["english1","telugu01","hindi001"],name:["step","step","step"]}],
      updatedAt:"v1"})),disabled:[],difficulty:1});
    if(path.includes("audio")||/english|hindi|telugu/.test(path))
      return new Response(new Blob(["fixture"],{type:"audio/wav"}));
    const png=atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
    return new Response(new Blob([Uint8Array.from(png,c=>c.charCodeAt(0)),window.rev||"v1"],{type:"image/png"}));
  };
  window.base="/api/mind-activities/one/";
`;
await browserTest(async({run,offline,reload})=>{
  await run(init+`await Mind.refreshActivities("one");`);
  await offline(true);
  assert.equal(await run("return navigator.onLine"),false);
  for(const activity of ["familyFamiliarity","music","memoryLane","kitchen","objects","routineRecall"]){
    const result=await run(`
      Mind.render("${activity}");
      await new Promise(r=>setTimeout(r,300));
      return [document.body.innerText.slice(0,100),document.querySelectorAll("button").length,
        !!document.querySelector("audio[src^=blob]")];
    `);
    console.log(activity,result);
    assert.ok(result[1]>=3 && !/not downloaded|loading|unable to load/i.test(result[0]));
    if(activity==="music")assert.ok(result[2]);
    if(activity==="memoryLane")assert.match(result[0],/memory title/);
  }
  assert.equal(await run(`
    for(const key of ["english1","telugu01","hindi001","picture2"]) {
      const response=await Mind.offlineActivity(base+"recall/kitchen/media/"+key);
      if(!(await response.blob()).size)throw Error(key);
    }
    await Mind.offlineActivity("/api/familiar-people/photo/p");
    await Mind.offlineActivity("/api/familiar-people/name-audio/p");
    await Mind.saveMindSession({patientId:"one",gameType:"familyFamiliarity",score:80,accuracy:80});
    await Mind.saveActivityResult("one","engagement",{mode:"music",durationSeconds:9});
    for(const mode of ["kitchenLearn","objectsFind","guidedRoutine"]) {
      await Mind.mindFetch(base+"recall/sessions",{method:"POST",body:JSON.stringify({sessionId:mode+"12345678",mode})});
    }
    login("two");
    try{await Mind.offlineActivity(base+"settings");throw Error("cross-account access");}
    catch(error){if(error.message!==Mind.missing)throw error;}
    return blocked;
  `),0);
  await reload();
  assert.equal(await run(init+`
    for(const key of ["settings","recall","content?kind=music","content?kind=memory","content/music/audio"])
      await Mind.offlineActivity(base+key);
    await Mind.offlineActivity("/api/reminders/one");
    await Mind.offlineActivity("/api/familiar-people/one");
    return navigator.onLine;
  `),false);
  await offline(false);
  const result=await run(`
    const ids=new Set(),uploaded=[];
    const original=window.fetch;
    window.fetch=async(url,opt)=>{
      const item=JSON.parse(opt.body);
      ids.add(item.sessionId||item.offlineId);
      uploaded.push(item);
      if(uploaded.length===1)throw Error("lost acknowledgement");
      return new Response(null,{status:201});
    };
    await Mind.flushActivities("one");await Mind.flushActivities("one");await Mind.flushActivities("one");
    window.fetch=original;
    window.rev="v2";await Mind.refreshActivities("one");
    const updated=await (await Mind.offlineActivity(base+"content/music/photo")).text();
    window.removed=true;await Mind.refreshActivities("one");
    const deleted=await Mind.offlineActivity(base+"content/music/photo").then(()=>false,()=>true);
    return [ids.size,uploaded.length,uploaded.some(x=>x.accuracy===80),updated.endsWith("v2"),deleted];
  `);
  assert.ok(result[0]>=5 && result[1]===result[0]+1);
  assert.deepEqual(result.slice(2),[true,true,true]);
  console.log("PASS six screens, media, reload, isolation, changes and retry");
});
