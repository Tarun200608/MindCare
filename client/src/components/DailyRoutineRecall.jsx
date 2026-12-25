import PatientBack from "./PatientBack";
import {useEffect,useRef,useState} from "react";
import {WorkspaceIcon as Icon} from "./WorkspaceShell";
import {getUIText} from "../uiTranslations";
import {activities,localized} from "./mindActivityContent";
import {mindFetch,patientPath,useMindAudio,useMindResource} from "./mindActivityServices";
import {Tile,chime,RecallState} from "../recall/Recall";
import {word} from "../recall/words";
import {cue,covers,makeRoutine,modes,periods,routineText,steps} from "./dailyRoutineContent";
import "./DailyRoutineRecall.css";

function send(id,record){
  return mindFetch(patientPath(id,"recall/sessions"),{method:"POST",keepalive:true,
    headers:{"Content-Type":"application/json"},body:JSON.stringify(record)});
}

export default function DailyRoutineRecall({patientId,language,onBack}){
  const preferences=useMindResource(patientPath(patientId,"settings"));
  const reminders=useMindResource("/api/reminders/"+patientId);
  const audio=useMindAudio(language,patientId);
  const [game,setGame]=useState(null);
  const [count,setCount]=useState(0);
  const [hint,setHint]=useState(0);
  const [saving,setSaving]=useState(false);
  const [failure,setFailure]=useState(null);
  const session=useRef(null),pending=useRef(false),heading=useRef(),cards=useRef([]);
  const lang=useRef(language);
  lang.current=language;
  const l=v=>localized(v,language);
  const t=k=>routineText[k]?l(routineText[k]):word(k,language)||getUIText(language,k);
  const level=game?.level||preferences.data?.settings?.difficulty||1;
  const guided=level===1;
  const total=game?.sequence.length;
  const done=!!game&&count===total;
  const target=game?.sequence[count];
  const prompt=!game?t("choose"):done?t("done"):hint?l(cue(target,"hint")):
    guided?l(cue(target,count?"next":"order")):t(count?"next":"remember");
  const repeat=()=>{
    if(game&&!done&&!guided&&hint)session.current.hints++;
    audio.speak(prompt);
  };
  useEffect(()=>{
    if(!preferences.data)return;
    audio.stop();
    const timer=setTimeout(()=>audio.speak(prompt),count&&!hint?190:40);
    return ()=>clearTimeout(timer);
  },[game,count,hint,language,preferences.data,prompt,audio.speak,audio.stop]);
  useEffect(()=>{
    if(!preferences.data)return;
    if(!game||done)heading.current?.focus();
    else if(guided||hint){
      const card=cards.current[target];
      card?.focus({preventScroll:true});
      card?.scrollIntoView({block:"nearest"});
    }else if(!count)heading.current?.focus();
  },[game,count,hint,preferences.data]);
  useEffect(()=>()=>{
    if(session.current&&!pending.current){
      send(patientId,{...session.current,language:lang.current,endedAt:new Date().toISOString()}).catch(()=>{});
    }
  },[patientId]);

  function begin(period){
    const next=makeRoutine(period,level,reminders.data?.reminders,preferences.data?.settings?.routineSteps);
    session.current={sessionId:Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),
      mode:modes[level-1],difficulty:level,routineCategory:period,topic:periods[period],
      startedAt:new Date().toISOString(),totalSteps:next.sequence.length,stepsCompleted:0,hints:0,completed:false};
    setGame(next);setCount(0);setHint(0);
  }
  async function persist(record){
    if(pending.current)return;
    pending.current=true;setSaving(true);
    try{
      await send(patientId,record);
      session.current=null;setFailure(null);
      if(!record.completed){setGame(null);setCount(0);setHint(0);}
    }catch{setFailure(record);}
    finally{pending.current=false;setSaving(false);}
  }
  function save(){
    return persist({...session.current,language,endedAt:new Date().toISOString()});
  }
  function showHint(){
    session.current.hints++;
    setHint(n=>n+1);
  }
  function tap(id){
    if(done||saving||failure)return;
    if(id!==target){showHint();return;}
    audio.stop();chime();
    session.current.stepsCompleted=count+1;
    setHint(0);setCount(count+1);
    if(count+1===total){session.current.completed=true;save();}
  }
  function back(){
    if(failure){onBack();return;}
    if(!game)return onBack();
    if(!done)return save();
    setGame(null);setCount(0);setHint(0);
  }
  const picture=(id,label)=><Tile picture={"routine:"+id} label={label} language={language}/>;
  return <main className="routine-sequence" data-picker={!game || undefined} lang={language}>
    <header>
      <PatientBack disabled={saving} onClick={back}>← {getUIText(language,"back")}</PatientBack>
      <h1 tabIndex={-1} ref={heading}>{l(activities.routineRecall)}</h1>
      <button onClick={repeat}><Icon name="speaker" size={28}/>{t("routinePlayInstructions")}</button>
    </header>
    {audio.unavailable&&<p role="status">{t("soundError")}</p>}
    {failure&&<p role="alert">{t("saveError")} <button disabled={saving} onClick={()=>persist(failure)}>{t("retry")}</button></p>}
    {!preferences.data?<RecallState resource={preferences} language={language}/>:!game?<section>
      <h2>{t("choose")}</h2>
      <div className="routine-periods">
        {periods.map((period,i)=><article key={i}>
          <button className="period-choice" onClick={()=>begin(i)}>
            {picture(covers[i],l(period))}
            <strong>{l(period)}</strong>
            <span className="period-start"><Icon name="play"/>{getUIText(language,"start")}</span>
          </button>
          <button aria-label={t("repeat")+" "+l(period)} onClick={()=>audio.speak(l(period))}><Icon name="speaker" size={28}/></button>
        </article>)}
      </div>
    </section>:done?<section className="routine-finish">
      {picture(15,t("good"))}<b aria-hidden="true">✓</b>
      <h2 role="status">{t("done")}</h2>
      <p>{t("steps")} · {count} / {total}</p>
      <button className="routine-primary" disabled={saving||!!failure} onClick={()=>begin(game.period)}>↻ {t("play")}</button>
      <button disabled={saving} onClick={onBack}><Icon name="home"/>{t("home")}</button>
    </section>:<section>
      <div className="routine-instruction">
        <h2>{l(periods[game.period])}</h2>
        <p>{t("order")}</p>
        <progress aria-label={t("steps")} max={total} value={count}/> <strong>{count} / {total}</strong>
        <button onClick={showHint} disabled={saving||!!failure}><Icon name="speaker"/>{t("hint")}</button>
        <div aria-live="polite" aria-atomic="true">{hint||guided?l(steps[target]):count?t("next"):t("remember")}</div>
      </div>
      <ol>
        {game.shown.map((id,i)=>{
          const position=game.sequence.indexOf(id);
          const complete=position<count;
          const active=(guided||hint>0)&&id===target;
          return <li key={id}>
            {guided&&i>0&&<span className="routine-arrow" aria-hidden="true">↓</span>}
            <button ref={el=>{cards.current[id]=el;}} aria-current={active?"step":undefined}
              aria-pressed={complete} disabled={saving||!!failure} onClick={()=>tap(id)}>
              <b>{guided||complete?position+1:""}</b>
              {picture(id,l(steps[id]))}
              <strong>{l(steps[id])}</strong>
              <span aria-hidden="true">{complete?"✓":active?"←":""}</span>
            </button>
          </li>;
        })}
      </ol>
    </section>}
  </main>;
}
