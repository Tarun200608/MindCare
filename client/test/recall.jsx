import DailyRoutineRecall from "../src/components/DailyRoutineRecall";
import {makeRoutine,steps} from "../src/components/dailyRoutineContent";
import {detail} from "../src/recall/words";
let routineLevel=1;
import {round,defaults,groups} from "../src/recall/basketCatalog";
import {recordings} from "../src/recall/telugu";
import {average,mindSessions} from "../src/utils/mindSessions";
import Performance from "../src/components/CognitivePerformance";
import {createRoot} from "react-dom/client";
import {MindActivitiesDashboard} from "../src/components/MindActivityUI";
import Recall from "../src/recall/Recall";
import Manager from "../src/recall/Manager";
import {questions,catalog} from "../src/recall/catalog";
import "../src/index.css";
if(!import.meta.env.DEV||location.hostname!=="localhost")throw Error();
const root=createRoot(document.querySelector("#root"));
const sessions=[],voices=[],checks=[];
const fetchAsset=window.fetch.bind(window);
window.fetch=async(path,opts)=>{
  if(path.endsWith("/sessions"))sessions.push(JSON.parse(opts.body));
  return Response.json({settings:{difficulty:routineLevel},difficulty:1,items:[],disabled:[]});
};
Object.defineProperty(window,"SpeechSynthesisUtterance",{value:class {constructor(text){this.text=text;}}});
const clips=[];
const originalPlay=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(){
  if(this.src.includes("/recall/te/")){
    clips.push(this.src);
    return Promise.resolve();
  }
  return originalPlay.call(this);
};
const speech=window.speechSynthesis;
speech.getVoices=()=>["en-IN","te-IN","hi-IN"].map(lang=>({lang}));
speech.speak=u=>voices.push(u.lang);
const wait=()=>new Promise(r=>setTimeout(r,150));
const all=s=>Array.from(document.querySelectorAll(s));
function check(condition,name){if(!condition)throw Error(name);checks.push(name);}
async function click(text){const button=all("button").find(b=>b.textContent.includes(text)&&!b.disabled);if(!button) throw Error("missing "+text);button.click();await wait();}
async function game(activity,language="en-IN"){
  root.render(<Recall key={activity} patientId="fixture" activity={activity} language={language} onBack={()=>{}}/>);
  await wait();
}
try{
  root.render(<MindActivitiesDashboard language="en-IN" patientId="fixture"/>);await wait();
  check(all(".mind-activity-card").length===6,"six");
  check(getComputedStyle(document.querySelector(".mind-card-grid")).gridTemplateColumns.split(" ").length===(innerWidth<=600?1:innerWidth<=1120?2:3),"grid-"+innerWidth);
  for(const level of [1,2,3]){
    const qs=questions(catalog.slice(8),null,level);
    check(qs.length===(level===1?3:5)&&qs.every(q=>q.options.includes(q.target)&&q.options.length===level+1),"level"+level);
  }
  const before=sessions.length;
  const routine=async language=>{
    root.render(<DailyRoutineRecall key={routineLevel} language={language} patientId="fixture" onBack={()=>{}}/>);
    await wait();
  };
  await routine("en-IN");
  check(all(".routine-periods article").length===4,"categories");
  await click("Morning Routine");
  const cards=()=>all(".routine-sequence li button");
  check(cards().length===3&&cards()[0].getAttribute("aria-current")==="step","guided");
  cards()[2].click();await wait();
  check(cards()[0].getAttribute("aria-current")==="step"&&all(".routine-arrow").length===2,"gentle");
  cards()[0].click();await wait();
  await routine("te-IN");await wait();
  check(clips.some(x=>x.endsWith("day-next1.mp3"))&&cards()[1].innerText.includes(steps[1][1]),"day-te");
  await routine("hi-IN");await wait();
  check(voices.includes("hi-IN")&&cards()[1].innerText.includes(steps[1][2]),"day-hi");
  check(document.documentElement.scrollWidth<=innerWidth&&all(".routine-sequence button").every(x=>x.offsetHeight>=56),"day-fit");
  cards()[1].click();await wait();cards()[2].click();await wait();
  check(!!document.querySelector(".routine-finish")&&sessions.at(-1).hints===1&&sessions.at(-1).stepsCompleted===3,"day-complete");
  for(routineLevel=2;routineLevel<=3;routineLevel++){
    await routine("en-IN");await click("Morning Routine");
    const expected=makeRoutine(0,routineLevel).sequence;
    check(cards().length===expected.length&&cards().some((b,i)=>!b.textContent.includes(steps[expected[i]][0])),"shuffle");
    await click("Show hint");
    for(const id of expected){await click(steps[id][0]);}
    check(sessions.at(-1).difficulty===routineLevel&&sessions.at(-1).completed,"level-saved");
  }
  check(detail({...sessions.at(-1),gameType:"routineRecall"},"en-IN").includes("With hints"),"history");
  check(makeRoutine(0,1,[{active:true,scheduledTime:"08:00",type:"hydration"}]).sequence.includes(6),"personal");
  sessions.splice(before);voices.length=0;
  await game("kitchen");await click("Lemon Water");await click("Learn a Recipe");
  await click("Next");check(document.querySelector("h2").textContent.includes("Pour"),"order");
  await click("Previous");await game("kitchen","te-IN");await game("kitchen","hi-IN");await game("kitchen");
  check(voices.includes("en-IN")&&voices.includes("hi-IN")&&!voices.includes("te-IN")&&clips.some(x=>x.endsWith("kitchen0-0.mp3")),"speech-"+voices.join(","));
  for(let i=0;i<5;i++)await click("Next");
  check(sessions[0].stepsViewed===5,"learning");
  await game("objects");await click("Find the Object");
  check(document.documentElement.scrollWidth<=innerWidth,"fits");
  const opts=all(".rec-options button");
  opts.find(b=>!document.querySelector("h2").textContent.includes(b.querySelector("img").alt)).click();
  await wait();check(document.body.innerText.includes("try again"),"retry");
  await click("Show hint");document.querySelector(".highlight").click();await wait();await click("Next");await click("Skip");await click("Skip");
  check(sessions[1].skippedQuestions===2&&sessions[1].attempts===2,"stats");
  await game("kitchen");await click("Idli");await click("Remember the Steps");await click("Show hint");check(all(".highlight").length===1,"recipe quiz");
  await game("objects");await click("Learn and Recognise");await click("Next");check(document.querySelector("h2").textContent.includes("Comb"),"object learning");
  root.render(<Manager kind="kitchen" patientId="fixture" language="en-IN"/>);await wait();
  await click("Preview");await click("Learn a Recipe");await click("Exit");await click("Add");
  check(all("fieldset").length===3,"editor");
  const records=mindSessions([],sessions.slice(0,2).map((s,i)=>({...s,_id:String(i),createdAt:new Date().toISOString(),durationSeconds:30,
    gameType:i?"objects":"kitchen",...(i?{accuracy:0}:{})})));
  check(average(records)==="0%"&&!records[1].scored!==!records[0].scored,"analytics");
  root.render(<Performance sessions={records} language="en-IN" range="all" statusLabel={x=>x}/>);await wait();
  check(all(".perf-table tbody tr").length===2,"recent");
  const filter=all("select").find(x=>Array.from(x.options).some(o=>o.value==="objects"));
  filter.value="objects";filter.dispatchEvent(new Event("change",{bubbles:true}));await wait();
  check(all(".perf-table tbody tr").length===1,"filter");
  await game("objects","te-IN");await click("చూసి గుర్తిద్దాం");
  check(clips.some(x=>x.endsWith("objects0-learn.mp3")),"object-clip");
  for(const level of [1,2,3])for(let pair=0;pair<4;pair++){
    const {deck,bins}=round({difficulty:level,items:[],disabled:[]},pair);
    check(deck.length===[0,3,5,8][level]&&bins.length===(level===3?3:2)&&deck.every(x=>bins.includes(x.category)),"deck");
  }
  await game("basket");
  await click("Fruits and Vegetables");
  check(document.documentElement.scrollWidth<=innerWidth&&all(".sort button").every(el=>el.offsetHeight>=56&&el.offsetWidth>=56),"basket-layout");
  const name=all(".sort-piece img")[0].alt;
  const correct=defaults.find(x=>x.name[0]===name).category;
  await game("basket","te-IN");
  check(clips.some(x=>x.includes("sort"+correct+"-")&&x.endsWith("-question.mp3")),"telugu");
  await game("basket","hi-IN");
  check(document.body.innerText.includes(groups[correct][2]),"hindi");
  await game("basket");
  const bin=i=>all(".sort-bin")[i];
  bin(1-correct).click();await wait();bin(1-correct).click();await wait();
  check(bin(correct).parentElement.classList.contains("sort-highlight"),"hint");
  bin(correct).click();await wait();
  check(all(".sort-piece")[0].getAnimations().length>0||matchMedia("(prefers-reduced-motion: reduce)").matches,"motion");
  await click("Next");await click("Skip");await click("Skip");
  check(sessions.at(-1).mode==="basket"&&sessions.at(-1).correctAnswers===0&&sessions.at(-1).hints===1&&sessions.at(-1).skippedQuestions===2,"basket-session");
  check(all(".sort-rim img").some(img=>img.alt===name),"sorted");
  await click("Play again");await click("Back");
  check(all(".sort-pairs article").length===4,"pairs");
  root.render(<Manager kind="basket" patientId="fixture" language="en-IN"/>);await wait();
  await click("Preview");await click("Animals and Birds");
  check(all(".sort-bin").length===2,"preview");
  await click("Home");await click("Add");
  check(all("fieldset input[type=file]").length===4,"custom");
  HTMLMediaElement.prototype.play=()=>Promise.reject(new Error("simulated missing audio"));
  speech.getVoices=()=>[];
  let fallback=false;
  window.fetch=async(path,opts)=>{
    if(path.endsWith("/speech")){fallback=JSON.parse(opts.body).language==="te-IN";return new Response("",{status:503});}
    return Response.json({difficulty:1,items:[],disabled:["kitchen0"]});
  };
  await game("kitchen","te-IN");await wait();
  check(all(".rec-grid article").length===7,"disabled");
  check(fallback&&document.body.innerText.includes("శబ్దం"),"fallback-error");
  const ctx=new OfflineAudioContext(1,1,24000);
  const keys=[...recordings.values()];
  for(let i=0;i<keys.length;i+=8){
    await Promise.all(keys.slice(i,i+8).map(async key=>{
      const file=await fetchAsset("/recall/te/"+key+".mp3");
      const decoded=await ctx.decodeAudioData(await file.arrayBuffer());
      if(decoded.duration<0.2||!decoded.getChannelData(0).some(x=>Math.abs(x)>.01))throw Error(key);
    }));
  }
  checks.push("decoded-"+keys.length);
  document.body.innerHTML="RECALL_PASS "+checks.join(" ");
}catch(e){document.body.innerHTML="RECALL_FAIL "+checks.join(" ")+" "+e.stack+" "+document.body.innerText.slice(0,120);}
