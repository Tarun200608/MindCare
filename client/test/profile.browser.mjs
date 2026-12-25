import {browserTest} from "./offlineChrome.mjs";
import {build} from "vite";
import assert from "node:assert/strict";

const [bundle]=await build({logLevel:"error",define:{"process.env.NODE_ENV":JSON.stringify("production")},
  build:{write:false,lib:{entry:"test/profileFixture.jsx",name:"Fixture",formats:["iife"]}}});
const code=bundle.output.find(file=>file.type==="chunk").code;
const init=`
  window.ui=Function(${JSON.stringify(code+";return Fixture")})();
  window.calls=0;
  window.confirm=message=>{window.dialog=message;return false;};
  window.patient={_id:"one",name:"Sample Patient",age:74,language:"English",gender:"female",
    connectedCaregiverPhone:"+1 (202) 555-0100",connectedCaregiverName:"Test Contact",profilePhotoUpdatedAt:"v1"};
  window.fetch=async url=>{
    calls++;
    if(!navigator.onLine) throw Error("Offline fetch");
    if(url.endsWith("profile-photo")){
      const png=atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
      return new Response(Uint8Array.from(png,c=>c.charCodeAt(0)),{headers:{"Content-Type":"image/png"}});
    }
    return Response.json({patient});
  };
  window.waitFor=async check=>{
    for(let n=0;n<100;n++){
      if(check())return;
      await new Promise(r=>setTimeout(r,30));
    }
    throw Error(document.body.innerText);
  };
  window.dial=()=>{window.dialog=null;document.querySelector(".launch-call").click();return window.dialog;};
  window.hasPhoto=()=>document.querySelector(".profile-avatar img")?.naturalWidth>0;
  ui.login("one");
`;
await browserTest(async({run,offline,reload})=>{
  await run(init+"await waitFor(hasPhoto);");
  await offline(true);
  await reload();
  assert.deepEqual(await run(init+`
    await waitFor(hasPhoto);
    return [navigator.onLine,calls,dial(),document.body.innerText.includes("Sample Patient"),
      document.body.innerText.includes("Test Contact"),document.body.innerText.includes("Failed to fetch")];
  `),[false,0,"Call +12025550100",true,true,false]);
  await run(`patient.caregiverPhone="+12025550123";`);
  await offline(false);
  await run(`await waitFor(()=>dial()==="Call +12025550123");`);
  await offline(true);
  await reload();
  assert.equal(await run(init+`
    await waitFor(hasPhoto);
    return dial();
  `),"Call +12025550123");
  await run(`patient.caregiverPhone="";patient.connectedCaregiverPhone="";`);
  await offline(false);
  await run(`await waitFor(()=>dial()==="setup");`);
  await offline(true);
  await reload();
  assert.equal(await run(init+`await waitFor(hasPhoto);return dial();`),"setup");
  assert.deepEqual(await run(`
    ui.login("two");
    await waitFor(()=>document.body.innerText.includes("Connect once"));
    return [dial(),document.body.innerText.includes("Sample Patient"),calls];
  `),["setup",false,0]);
  console.log("PASS offline emergency confirmation, profile, avatar, refresh, account isolation and first use");
});
