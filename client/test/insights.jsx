import {socket} from "../src/socket";
import {createRoot} from "react-dom/client";
import {getUIText} from "../src/uiTranslations";
import "../src/index.css";
import "../src/App.css";
import "../src/components/CarePlan.css";
import "../src/PatientMobile.css";
import CareInsights from "../src/components/CareInsights";

const root=createRoot(document.querySelector("#root"));
const stamp = new Date().toISOString();
const date = stamp.slice(0,10);
const card={id:"performance-basket",group:"basket",activity:"basket",practice:"basket",priority:"medium",
  reason:"Declining",level:1,latest:stamp,start:stamp,split:stamp,count:6,recent:65,previous:80,change:-15,date};
let status="suggested", offline=false;
const original=window.fetch;
window.fetch=async(url,options)=>{
  if(!String(url).includes("/api/")) return original(url,options);
  if(offline)throw Error();
  if(options.body) {
    if(JSON.parse(options.body).title!=="Edited") throw Error();
    status="added";
  }
  return Response.json({date,insights:url.includes("second")?[]:[{...card,status},
    ...["a","b","c"].map(id=>({id,date,status:"suggested",reason:"support",mood:"sad",priority:"medium",latest:stamp}))]});
};
const check=(ok,message)=>{if(!ok)throw Error(message);};
const find=sel=>document.querySelector(sel);
async function wait(condition){
  for(let i=0;i<100;i++){
    if(condition())return;
    await new Promise(resolve=>setTimeout(resolve,30));
  }
  throw Error("Timeout "+condition);
}
async function run(){
  for(const language of ["en-IN","hi-IN","te-IN"]){
    const render=id=>root.render(<CareInsights key={language+id} patient={{_id:id,name:"Demo"}} language={language}/>);
    const label=k=>getUIText(language,"insight_"+k);
    status="suggested";
    render("first");
    await wait(()=>find(".ci-card"));
    check(document.querySelectorAll(".ci-card").length===3,"initial limit");
    check(!find(".ci").innerText.includes("insight_"),"translation");
    check(document.documentElement.scrollWidth<=innerWidth,"overflow "+language);
    find(".ci [aria-expanded]").click();
    await wait(()=>document.querySelectorAll(".ci-card").length===4);
    find(".ci-decision button").click();
    await wait(()=>find("dialog input"));
    check(find("dialog").scrollWidth<=find("dialog").clientWidth+1,"editor width");
    find("dialog input").value="Edited";
    find("dialog button[type=submit]").click();
    await wait(()=>find(".ci").innerText.includes(label("added")));
    status="completed";
    socket.listeners("plan:changed").forEach(listener=>listener({patientId:"first"}));
    await wait(()=>find(".ci").innerText.includes(label("completed")));
    render("second");
    await wait(()=>find(".ci").innerText.includes(label("empty")));
    check(!find(".ci-card"),"patient isolation");
    offline=true;
    render("offline");
    await wait(()=>find(".ci [role=alert]"));
    offline=false;
    find(".ci [role=alert] button").click();
    await wait(()=>find(".ci-card"));
    root.render(null);
    await wait(()=>!find(".ci"));
  }
}
run().then(()=>document.title="PASS "+innerWidth).catch(e=>document.title="FAIL "+e.message);
