import PatientBack from "../components/PatientBack";
import {missing,missingText} from "../activityOffline";
import {useState,useEffect,useRef} from "react";
import {activities,localized} from "../components/mindActivityContent";
import {mindFetch,patientPath,useMindAudio,useMindAsset,useMindResource} from "../components/mindActivityServices";
import {itemsFor,questions,categories} from "./catalog";
import {word} from "./words";
import "./recall.css";
import Basket from "./Basket";

const assetPath=(patient,id,key)=>patientPath(patient,"recall/"+id+"/media/"+key);
export function Tile({picture,label,patient,id,language}){
  const [failed,setFailed]=useState(false);
  const [sheet,index]=picture.split(":");
  const asset=useMindAsset(index==null?assetPath(patient,id,picture):null);
  const cols=["warm","cool"].includes(sheet)?5:4;
  const rows=sheet==="objects"?6:4;
  return <span className="rec-picture">
    {failed||asset?.failed?<span>{label} · {navigator.onLine ? word("error",language) : missingText(language)}</span>:
    index!=null?<img src={"/recall/"+sheet+".png"} onError={()=>setFailed(true)} alt={label} style={{width:cols*100+"%",height:rows*100+"%",left:-(index%cols)*100+"%",top:-Math.floor(index/cols)*100+"%"}}/>:
    asset?.url?<img src={asset.url} alt={label} onError={()=>setFailed(true)}/>:word("loading",language)}
  </span>;
}
export function RecallState({resource,language}){
  return <div role="status">{resource.error===missing ? missingText(language) : word(resource.error?"error":"loading",language)}
    {resource.error&&<button onClick={resource.reload}>{word("retry",language)}</button>}</div>;
}
export default function Recall(props){
  const resource=useMindResource(props.preview?null:patientPath(props.patientId,"recall"));
  if(!props.preview&&(!resource.data||resource.error)) return <RecallState resource={resource} language={props.language}/>;
  if(props.activity==="basket") return <Basket {...props} data={props.preview||resource.data}/>;
  return <Game {...props} data={props.preview||resource.data}/>;
}
function RecipeSpeaker({item,patientId,language,audio}){
  const key=localized(item.audio,language);
  const name=localized(item.name,language);
  const asset=useMindAsset(key?assetPath(patientId,item.id,key):null);
  return <button aria-label={word("repeat",language)+" "+name} onClick={()=>{
    if(asset?.url) audio.playElement(new Audio(asset.url),name,undefined,()=>audio.speak(name));
    else audio.speak(name);
  }}>🔊</button>;
}
export function chime(){
  try {
    const ctx=new AudioContext(), osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.frequency.value=660;
    gain.gain.value=.07;
    gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.15);
    osc.connect(gain).connect(ctx.destination);
    osc.onended=()=>ctx.close();
    osc.start();osc.stop(ctx.currentTime+.16);
  } catch { /* Voice and checkmark still provide feedback. */ }
}
function Game({autoVoice=true,language,patientId,activity,data,onBack,preview,selected,guided}){
  const kitchen=activity==="kitchen";
  const [pool]=useState(()=>itemsFor(data,activity));
  const [recipe,choose]=useState(()=>kitchen?pool.find(x=>x.id===selected):null);
  const [mode,setMode]=useState("");
  const [deck,setDeck]=useState([]);
  const [index,move]=useState(0);
  const [feedback,say]=useState("");
  const [voice,toggle]=useState(autoVoice);
  const [done,finish]=useState(false);
  const [saving,setSaving]=useState(false);
  const [failure,fail]=useState(null);
  const session=useRef(null);
  const pending=useRef(false);
  const heading=useRef();
  const audio=useMindAudio(language,patientId);
  const t=k=>word(k,language), l=v=>localized(v,language);
  const learn=mode.endsWith("Learn");
  const current=deck[index];
  const target=current?.target;
  const correct=feedback==="good";
  const picking=kitchen&&!recipe;
  const owner=x=>recipe?.id||x.id;
  const tile=x=><Tile key={x.picture} picture={x.picture} label={l(x.name)} patient={patientId} id={owner(x)} language={language}/>;
  const name=l(target?.name);
  const prompt=!pool.length?t("empty"):done?t("done")+" "+l(recipe?.name):picking?t("choose"):
    !mode?(kitchen?l(recipe.name)+". "+t("kModes"):t("oModes")):
    learn?name+(kitchen?"":". "+l(target.purpose)):
    kitchen?(current.previous?l(current.previous.name)+". "+t("after"):t("first")):
    current.purpose?l(target.purpose)+". "+t("use"):t("find")+name;
  const message=correct?t("good")+" "+name:feedback==="again"?t("again"):feedback==="hint"?name:prompt;
  const narration=kitchen&&!mode?t("safe")+" "+message:correct?message+". "+t("next"):message;
  const spoken=learn&&!done?target:null;
  const clip=l(spoken?.audio);
  const recording=useMindAsset(clip?assetPath(patientId,owner(spoken),clip):null);
  const listen=()=>{
    if(recording?.url){
      const element=new Audio(recording.url);
      audio.playElement(element,narration,undefined,()=>audio.speak(narration));
    }else audio.speak(narration);
  };
  useEffect(()=>{
    audio.stop();
    if(voice && (!clip||recording)){
      const timer=setTimeout(listen,correct?200:40);
      return ()=>clearTimeout(timer);
    }
  },[language,voice,narration,recording,clip,index,mode]);
  useEffect(()=>{heading.current?.focus();},[index,mode,recipe,done]);
  const activeLanguage=useRef(language);
  activeLanguage.current=language;
  useEffect(()=>()=>{
    if(session.current&&!pending.current&&!guided&&!preview){
      mindFetch(patientPath(patientId,"recall/sessions"),{method:"POST",keepalive:true,headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...session.current,language:activeLanguage.current,completed:false,endedAt:new Date().toISOString()})}).catch(()=>{});
    }
  },[]);
  const begin=next=>{
    const learning=next.endsWith("Learn");
    const first=pool.find(x=>x.id===selected);
    const items=recipe?.steps||[...pool].sort((a,b)=>Number(b===first)-Number(a===first));
    const list=learning?items.map(target=>({target})):questions(pool,recipe,data.difficulty,first);
    const topic=recipe?.name||[0,1,2].map(i=>[...new Set(list.map(q=>categories[q.target.category][i]))].join(", "));
    session.current={sessionId:Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),mode:next,topic,difficulty:data.difficulty,startedAt:new Date().toISOString(),
      totalQuestions:learning?0:list.length,answered:0,correctAnswers:0,attempts:0,hints:0,skippedQuestions:0,stepsViewed:learning?1:0};
    setMode(next);setDeck(list);move(0);say("");finish(false);
  };
  const save=async(completed,record)=>{
    if(pending.current)return;
    audio.stop();
    const payload=record||{...session.current,completed,language,endedAt:new Date().toISOString()};
    if(session.current&&!preview&&!guided){
      pending.current=true;setSaving(true);
      try{
        await mindFetch(patientPath(patientId,"recall/sessions"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      }catch{fail(payload);return;}
      finally{pending.current=false;setSaving(false);}
    }
    session.current=null;fail(null);
    if(completed)finish(true);else onBack();
  };
  const next=skip=>{
    if(skip)session.current.skippedQuestions++;
    if(index+1===deck.length)return save(true);
    if(learn)session.current.stepsViewed=Math.max(index+2,session.current.stepsViewed);
    say("");move(index+1);
  };
  const answer=x=>{
    const s=session.current;
    s.attempts++;
    if(x===target){
      if(!current.tried)s.correctAnswers++;
      s.answered++;
      audio.stop();if(voice)chime();
      say("good");
    }else {current.tried=true;if(feedback==="again"&&voice)audio.speak(t("again"));else say("again");}
  };
  const learnMode=activity+"Learn",quizMode=kitchen?"kitchenRecall":"objectsFind";
  return <section className="rec" lang={language}>
    <div className="rec-bar">
      <strong>{localized(activities[activity],language)}</strong>
      <PatientBack disabled={saving} onClick={()=>failure?(()=>{session.current=null;onBack();})():save(false)}>← {t("exit")}</PatientBack>
      <button aria-pressed={voice} onClick={()=>toggle(!voice)}>{voice?"🔊":"🔇"} {t("voice")}</button>
      <button onClick={listen}>🔊 {t("repeat")}</button>
    </div>
    <h2 ref={heading} tabIndex={-1}>{done?"✓ ":null}{prompt}</h2>
    {kitchen&&!done&&<p className="rec-safe">{t("safe")}</p>}
    {audio.unavailable&&<p role="status">{t("soundError")}</p>}
    {failure?<p role="alert">{t("saveError")} <button disabled={saving} onClick={()=>save(failure.completed,failure)}>{t("retry")}</button></p>:
    !pool.length?null:done?<><div className="rec-main">{tile(recipe||{picture:"covers:14",name:[]})}</div>
      <div className="rec-bar"><button className="rec-primary" onClick={()=>begin(mode)}>↻ {t("play")}</button>
      <PatientBack inlineOnly onClick={onBack}>← {t("back")}</PatientBack></div></>:
    picking?<div className="rec-grid">{pool.map(x=><article key={x.id}>
      <button onClick={()=>choose(x)}>{tile(x)}{l(x.name)}</button>
      <div className="rec-bar"><RecipeSpeaker item={x} patientId={patientId} language={language} audio={audio}/>
      <button className="rec-primary" onClick={()=>choose(x)}>▶ {t("start")}</button></div>
    </article>)}</div>:!mode?<><div className="rec-grid rec-pair">
      {[learnMode,quizMode].map((m,i)=><button key={m} disabled={i===1&&!kitchen&&pool.length<2} onClick={()=>begin(m)}>
        {tile({picture:"covers:"+((kitchen?10:12)+i),name:[]})}{t(m)}</button>)}</div>
      {!kitchen&&pool.length<2&&<p>{t("few")}</p>}
      {kitchen&&!preview&&<button onClick={()=>choose(null)}>← {t("choose")}</button>}</>:
    <>
      <div className="rec-progress"><progress value={index+1} max={deck.length}/> {index+1} / {deck.length}</div>
      {learn?<button className="rec-main" onClick={()=>audio.speak(name)}>{tile(target)}</button>:
      <div className="rec-grid rec-options" style={{"--columns":current.options.length}}>
        {current.options.map(x=><button key={x.picture} disabled={correct||saving} className={x===target&&(correct||feedback==="hint")?"highlight":""} onClick={()=>answer(x)}>
          {tile(x)}{x===target&&correct&&<b>✓</b>}</button>)}
      </div>}
      <p role="status">{feedback&&message}</p>
      <div className="rec-bar">
        {learn?<button disabled={!index||saving} onClick={()=>move(index-1)}>← {t("prev")}</button>:
        <><button disabled={correct||saving} onClick={()=>{session.current.hints++;if(feedback==="hint"&&voice)audio.speak(name);say("hint");}}>💡 {t("hint")}</button>
        <button disabled={correct||saving} onClick={()=>next(true)}>{t("skip")} ↷</button></>}
        <button className="rec-primary" disabled={saving||(!learn&&!correct)} onClick={()=>next(false)}>{saving?t("loading"):t("next")+" →"}</button>
      </div>
    </>}
  </section>;
}
