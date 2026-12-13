// Browser fixture. Run through Vite in development only, in an isolated browser profile.
import {createRoot} from "react-dom/client";
import "../src/index.css";
import App from "../src/App";
import {socket} from "../src/socket";
if(!import.meta.env.DEV || !["localhost","127.0.0.1"].includes(location.hostname)) throw Error("Local tests only");
const q=selector=>document.querySelector(selector);
if(!location.search){
  const checks=[];
  for(const width of [375,820,1440]){
    const frame=document.createElement("iframe");
    frame.width=width;frame.height=900;frame.src="?size="+width;
    document.body.appendChild(frame);
  }
  window.addEventListener("message",event=>{
    if(event.origin!==location.origin || !event.data?.journeyTest)return;
    checks.push(event.data.journeyTest);
    if(checks.length===3)document.body.innerText="JOURNEY_TEST "+JSON.stringify(checks);
  });
}else{
  const checks=[innerWidth];
  const wait=(ms=240)=>new Promise(resolve=>setTimeout(resolve,ms));
  const record=(key,value)=>{checks.push([key,value]);};
  const root=createRoot(q("#root"));
  const patient={_id:"sample",name:"Sample",patientCode:"0000",safeZone:{enabled:true,latitude:17,longitude:83,radiusMeters:100}};
  const now=new Date().toISOString();
  const point={latitude:17.002,longitude:83,accuracyMeters:5,capturedAt:now};
  const state={patientId:"sample",home:{latitude:17,longitude:83,primary:"1234567890",name:"Home",independent:true,staleSeconds:90,inactivitySeconds:180,wrongTurns:3},
    location:point,safeZone:patient.safeZone,gps:"available",routingConfigured:true,
    event:{_id:"event",patientId:"sample",createdAt:now,status:"active",distanceFromSafeZoneMeters:120,lastKnownLocation:point,safeZone:patient.safeZone}};
  const commands=[];
  let reported=false,reportFix,gpsError,blocked=false,accuracy=6;
  const maps=[];
  window.open=url=>{if(blocked)return null;maps.push(url);return {};};
  let requestedPatient;
  const plan={date:"2026-12-13",focus:"mood",items:[],progress:{completed:0,total:0}};
  const notes=["Book","Fruit","Music"].map((_title,index)=>({_id:String(index),title:_title,seconds:12,createdAt:now}));
  const personal=[];
  const fake=async(url,options={})=>{
    const path=String(url);
    if(path.includes("/voice-notes")){
      if(options.method==="POST"){
        const note={_id:"test",title:options.body.get("title"),seconds:Number(options.body.get("seconds")),createdAt:now};
        notes.unshift(note);
        return Response.json(note);
      }
      if(options.method==="PATCH")return Response.json(Object.assign(notes[0],JSON.parse(options.body)));
      if(options.method==="DELETE"){notes.shift();return new Response(null,{status:204});}
      if(path.endsWith("/audio"))return new Response(new Blob(["audio"]));
      return Response.json({notes});
    }
    if(path.endsWith("/reminders") && options.method==="POST"){
      const reminder={...JSON.parse(options.body),_id:String(personal.length),active:true};
      personal.push(reminder);
      return Response.json({reminder});
    }
    if(path.endsWith("/voice"))return new Response(new Blob(["clip"],{type:"audio/wav"}));
    if(path.endsWith("/reminders/sample"))return Response.json({reminders:personal});
    if(path.includes("/daily-care-plan/")){
      if(options.body){
        const {title,instructions,time}=JSON.parse(options.body);
        plan.items=[{title,instructions,scheduledTime:time,key:"custom-1",type:"custom",canComplete:true}];
        plan.progress.total=1;
      }
      return Response.json({plan});
    }
    if(path.endsWith("/connections/request")){
      requestedPatient=JSON.parse(options.body).patientId;
      return Response.json({success:true});
    }
    if(path.endsWith("/safe-zone")){
      state.safeZone={...state.safeZone,...JSON.parse(options.body),updatedAt:new Date().toISOString()};
      return Response.json({safeZone:state.safeZone});
    }
    if(path.endsWith("/location"))reported=true;
    if(path.endsWith("/action")){
      const {action,eventId}=JSON.parse(options.body); commands.push([action,eventId]);
    }
    if(path.includes("/home-safety/"))return Response.json(state);
    return Response.json({patient,patients:[{patient}],moods:[],entries:[],sessions:[],connections:[],alerts:state.event?[state.event]:[],
      plan:{items:[],progress:{completed:0,total:0}},reminders:[],adherence:{total:0,logs:[]}});
  };
  window.fetch=fake;
  socket.connect=()=>socket;
  Object.defineProperty(navigator,"geolocation",{value:{watchPosition:cb=>{reportFix=cb;cb({timestamp:Date.now(),coords:{latitude:17.002,longitude:83,accuracy:5}});return 1;},clearWatch(){},getCurrentPosition(ok,fail){if(gpsError)fail(gpsError);else ok({timestamp:Date.now(),coords:{latitude:17.003,longitude:83.1,accuracy}});}}});
  Object.defineProperty(window,"speechSynthesis",{value:{cancel(){},getVoices:()=>[],speak:u=>{u.onstart?.();setTimeout(()=>u.onend?.(),20);}}});
  // This isolated fixture uses session-specific fake data, never the server.
  const settings={mindset_ner_user:JSON.stringify({name:"Test",patientId:"sample",role:"patient",patientCode:"0000",profilePhotoUpdatedAt:null}),mindset_ner_token:"test"};
  Object.defineProperty(window,"localStorage",{value:{getItem:key=>settings[key]||null,setItem:(k,v)=>settings[k]=v,removeItem:k=>delete settings[k]}});
  function render(role){
    settings.mindset_ner_user=JSON.stringify({...JSON.parse(settings.mindset_ner_user),role});
    root.render(<App key={role}/>);
  }
  const size=()=>q(".workspace-content").scrollWidth-q(".workspace-content").clientWidth;
  async function run(){
    render("patient");await wait(500);
    record("homeAlert",!!q(".guide-warning")&&!!q(".sidebar-home")&&!commands.length);
    const start=async()=>{q(".guide-primary").click();await wait(100);};
    const msg=()=>q(".quick-home [role=status]").textContent;
    const lang=q(".dashboard-language-selector select");
    for(const [code,label] of [["te-IN","నన్ను"],["hi-IN","मुझे"],["en-IN","Take Me Home"]]){
      lang.value=code;lang.dispatchEvent(new Event("change",{bubbles:true}));await wait(100);
      record(code,q(".guide-primary").textContent.includes(label)&&size()===0);
    }
    const original=state.home;
    const refresh=async()=>{window.dispatchEvent(new Event("focus"));await wait(120);};
    state.home=null;await refresh();await start();record("missingHome",msg().includes("set your home"));
    state.home={...original,independent:false};await refresh();await start();record("companion",msg().includes("together"));
    state.home=original;await refresh();
    gpsError={code:1};accuracy=75;blocked=true;await start();record("blocked",msg().includes("could not open"));
    blocked=false;q(".sidebar-home").click();await wait(150);
    record("mapsOnly",maps.length===1&&maps[0]==="https://www.google.com/maps/dir/?api=1&destination=17,83");
    record("reporting",reported);
    record("emergency",!!q(".workspace-emergency"));
    record("layout",size());
    record("recentNotes",document.querySelectorAll(".vn-list article").length===2);
    q(".vn-heading button").click();await wait();
    record("allNotes",document.querySelectorAll(".vn-list article").length===3);
    const OriginalAudio=window.Audio;
    let playedNote=false;
    window.Audio=class {play(){playedNote=true;}pause(){}};
    q(".vn-play").click();await wait();
    record("playNote",playedNote);
    window.Audio=OriginalAudio;
    Object.defineProperty(navigator,"mediaDevices",{value:{getUserMedia:async()=>({getTracks:()=>[]})}});
    window.MediaRecorder=class {
      mimeType="audio/webm";
      start(){this.state="recording";}
      stop(){this.ondataavailable({data:new Blob(["test"])});this.onstop();}
    };
    q(".vn-record").click();await wait();q(".vn-record").click();await wait();
    q(".vn-card input").value="Walk";
    q(".vn-card form").requestSubmit();await wait();
    record("recordNote",q(".vn-list strong").innerText==="Walk");
    q(".vn-title").click();await wait();
    q(".vn-card input").value="Park";
    q(".vn-card form").requestSubmit();await wait();
    record("renameNote",q(".vn-list strong").innerText==="Park");
    window.confirm=()=>true;
    q(".vn-delete").click();await wait();
    record("deleteNote",q(".vn-list strong").innerText==="Book");
    record("noNavigation",!q(".going-home") && !commands.length);
    state.event=null;state.zoneState="returned";state.eventId="event";
    window.dispatchEvent(new Event("focus"));await wait(160);
    record("returned",!q(".guide-warning")&&msg().includes("back in your usual"));
    reportFix({timestamp:Date.now()-5000,coords:{latitude:17,longitude:83,accuracy:5}});
    await wait(3600);
    reportFix({timestamp:Date.now(),coords:{latitude:17,longitude:83,accuracy:5}});await wait(200);
    record("atHome",msg().includes("reached home")&&!!q(".quick-home"));
    render("caregiver");await wait(550);
    q("#workspace-nav button:nth-child(2)").click();await wait();
    record("connect",!!q(".connect-empty-card") && size()===0);
    const code=q("#patientId");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(code,"0000");
    code.dispatchEvent(new Event("input",{bubbles:true}));await wait();
    q(".connect-search-row button").click();await wait();
    record("result",!!q(".connect-result-card") && size()===0);
    q(".connect-request-button").click();await wait();
    record("request",requestedPatient==="sample" && !!q(".connect-success") && q(".connect-request-button").disabled);
    q(".connect-back-button").click();await wait();
    record("back",!q(".connect-patient-page"));
    q("#workspace-nav button:nth-child(3)").click();await wait();
    record("recordControls",!!q(".rm-voice input[type=file]") && !!q(".rm-voice button"));
    q("#workspace-nav button:first-child").click();await wait();
    record("noEvent",!q(".journey-card"));
    state.event={_id:"event",patientId:"sample",createdAt:now,status:"active",lastKnownLocation:point,safeZone:patient.safeZone};
    window.dispatchEvent(new Event("focus"));await wait();
    record("careAlert",!!q(".journey-card")&&commands.some(([a,id])=>a==="seen"&&id==="event"));
    q("#workspace-nav button:nth-child(6)").click();await wait(550);
    const monitor=()=>q("#caregiver-safety input[role=switch]");
    monitor().click();await wait();
    record("off",!monitor().checked && !state.safeZone.enabled);
    for(let i=0;i<2;i++){
      q("#workspace-nav button:first-child").click();await wait();
      q("#workspace-nav button:nth-child(6)").click();await wait();
    }
    record("staysOff",!monitor().checked);
    monitor().click();await wait();
    record("on",monitor().checked && state.safeZone.enabled);
    record("oneAlert",!q(".journey-card.urgent") && document.querySelectorAll(".safety-history article").length===1);
    record("simplifiedSafety",!q(".journey-tools") && !!q(".emergency-directions-link") && !/Start navigation|Acknowledge/i.test(q(".safety-history article").innerText));
    record("careWidth",size());
    q("#workspace-nav button:nth-child(4)").click();await wait();
    q(".task-add").click();await wait();
    q(".task-editor input[name=title]").value="Read together";
    q(".task-editor input[name=time]").value="16:30";
    q(".task-editor button[type=submit]").click();await wait();
    record("addTask",q(".plan-task").innerText.includes("Read together") && size()===0);
    q(".task-edit").click();await wait();
    q(".task-editor textarea").value="Choose a favourite book";
    q(".task-editor button[type=submit]").click();await wait();
    record("editTask",q(".plan-task").innerText.includes("favourite book"));
    render("patient");await wait();
    record("patientTask",!!q(".daily-care-items button") && q(".daily-care-items").innerText.includes("favourite book") && !q(".task-edit"));
    q("#workspace-nav button:nth-child(4)").click();await wait();
    for(const recurrence of ["once","daily","weekly"]){
      q(".personal-reminder button").click();await wait();
      const form=q(".personal-reminder form");
      form.elements.title.value="Test "+recurrence;
      form.elements.scheduledTime.value="15:15";
      const repeat=form.querySelector("select:not([name])");
      repeat.value=recurrence;repeat.dispatchEvent(new Event("change",{bubbles:true}));await wait();
      if(recurrence==="once")form.elements.scheduledDate.value="2099-05-04";
      form.requestSubmit();await wait();
      const saved=personal.at(-1);
      record(recurrence,saved?.patientId==="sample" && saved.recurrence===recurrence &&
        q(".patient-reminders-list").innerText.includes(saved.title) && (recurrence!=="weekly" || saved.daysOfWeek.length===1));
    }
    let played=0,spoken=0,paused=0;
    window.Audio=class {
      play(){played++;this.onplaying?.();return Promise.resolve();}
      pause(){paused++;}
    };
    window.speechSynthesis.speak=u=>{spoken++;u.onend?.();};
    const due={_id:"voice-test",type:"hydration",title:"Water",active:true,recurrence:"daily",scheduledTime:new Date().toTimeString().slice(0,5),hasVoice:true};
    personal.splice(0,personal.length,due);
    window.dispatchEvent(new Event("focus"));await wait();
    record("caregiverAudio",played===1 && spoken===0);
    q(".patient-reminder-overlay button:last-of-type").click();await wait();
    record("stopped",paused===1);
    personal[0]={...due,_id:"no-voice",hasVoice:false};
    window.dispatchEvent(new Event("focus"));await wait();
    record("autoSpeech",spoken===1);
  }
  run().catch(e=>checks.push(String(e),e.stack?.slice(0,210),document.body.innerText.slice(0,190))).finally(()=>parent.postMessage({journeyTest:checks},location.origin));
}
