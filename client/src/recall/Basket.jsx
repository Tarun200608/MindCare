import {useEffect,useRef,useState} from "react";
import {Tile,chime} from "./Recall";
import {localized} from "./localized";
import {word} from "./words";
import {groups,pairs,defaults,round,settings,phrases} from "./basketCatalog";
import {mindFetch,patientPath,useMindAudio,useMindAsset} from "../components/mindActivityServices";
import "./basket.css";

function submit(patientId,payload){
  return mindFetch(patientPath(patientId,"recall/sessions"),{method:"POST",keepalive:true,
    headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
}
export default function Basket({autoVoice=true,patientId,language,data,preview,selected,guided,onBack}){
  const config=data.basket||settings;
  const chosen=selected&&data.items.find(x=>x._id===selected);
  const [game,setGame]=useState(null);
  const [index,setIndex]=useState(0);
  const [feedback,setFeedback]=useState("");
  const [errors,setErrors]=useState(0);
  const [sorted,setSorted]=useState([]);
  const [done,setDone]=useState(false);
  const [busy,setBusy]=useState(false);
  const [retry,setRetry]=useState(null);
  const session=useRef(null),heading=useRef(),object=useRef(),animation=useRef(),pending=useRef(false);
  const audio=useMindAudio(language,patientId);
  const l=v=>localized(v,language),t=k=>word(k,language);
  const item=game?.deck[index];
  const accepted=feedback==="yes";
  const code=l(item?.audio);
  const clip=useMindAsset(code?patientPath(patientId,"recall/"+item.id+"/media/"+code):null);
  const message=retry?t("saveError"):done?t(session.current?.assisted?"helped":"sorted"):
    !game?t(config.enabled||preview?"intro":"off"):feedback==="wrong"?t("tryOther"):l(phrases(item)[feedback||"question"]);
  const activeLanguage=useRef(language);
  activeLanguage.current=language;
  function begin(pair){
    const next=round(data,pair,chosen?.id||chosen?._id);
    session.current={sessionId:Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),startedAt:new Date().toISOString(),
      mode:"basket",difficulty:data.difficulty||1,topic:pairs[pair].map((label,i)=>next.bins.length===3?label+" · "+groups[next.bins[2]][i]:label),totalQuestions:next.deck.length,attempts:0,hints:0,
      correctAnswers:0,answered:0,skippedQuestions:0,stepsViewed:0};
    setGame({...next,pair});setDone(false);setIndex(0);setSorted([]);setFeedback("");setErrors(0);
  }
  useEffect(()=>{if(chosen)begin(Math.floor(chosen.category/2));},[]);
  useEffect(()=>()=>{
    const record=session.current;
    if(record&&!record.endedAt&&!preview&&!guided&&!pending.current){
      submit(patientId,{...record,completed:false,language:activeLanguage.current,endedAt:new Date().toISOString()}).catch(()=>{});
    }
    animation.current?.cancel();
  },[]);
  useEffect(()=>{
    audio.stop();
    if (!autoVoice && !game) return;
    const timer=setTimeout(()=>audio.speak(message),accepted?200:50);
    return ()=>clearTimeout(timer);
  },[language,message,index,game,done]);
  useEffect(()=>{heading.current?.focus();},[index,game,done]);
  async function leave(action,record){
    if(pending.current)return;
    audio.stop();
    animation.current?.cancel();
    if(game&&!done&&!preview&&!guided){
      const payload=record||{...session.current,completed:action==="finish",language,endedAt:new Date().toISOString()};
      pending.current=true;setBusy(true);
      try{await submit(patientId,payload);}
      catch{setRetry({action,payload});return;}
      finally{setBusy(false);pending.current=false;}
    }
    setRetry(null);
    if(action==="finish"){
      const s=session.current;
      s.endedAt=new Date().toISOString();
      s.assisted=s.hints||s.skippedQuestions||s.attempts>s.answered;
      setDone(true);setFeedback("");return;
    }
    session.current=null;
    if(action==="home"||chosen)onBack();
    else {setGame(null);setDone(false);setFeedback("");}
  }
  function hint(){
    session.current.hints++;
    if(feedback==="hint")audio.speak(message);
    setFeedback("hint");
  }
  function choose(category,button){
    if(accepted||busy)return;
    const s=session.current;
    s.attempts++;
    if(category!==item.category){
      setErrors(errors+1);
      if(errors||feedback==="hint")hint();else setFeedback("wrong");
      return;
    }
    if(!errors)s.correctAnswers++;
    s.answered++;
    audio.stop();chime();
    const from=object.current.getBoundingClientRect(),to=button.querySelector(".sort-rim").getBoundingClientRect();
    if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      const dx=to.left+to.width/2-from.left-from.width/2,dy=to.top-from.top-from.height/2;
      animation.current=object.current.animate?.([{transform:"translate(0,0)"},{transform:"translate("+dx+"px,"+dy+"px) scale(.28)"}],{duration:540,easing:"ease-in-out"});
    }
    setSorted([...sorted,item]);setFeedback("yes");
  }
  function advance(){
    if(!accepted)session.current.skippedQuestions++;
    if(index+1===game.deck.length)return leave("finish");
    animation.current?.cancel();setFeedback("");setErrors(0);setIndex(index+1);
  }
  function picture(x){
    return <Tile key={x.id} picture={x.picture} label={l(x.name)} patient={patientId} id={x.id} language={language}/>;
  }
  function speaker(text){
    return <button type="button" aria-label={t("repeat")+" "+text} onClick={()=>audio.speak(text)}>🔊</button>;
  }
  return <section className="rec sort" lang={language}>
    <header className="rec-bar">
      {game&&<button disabled={busy} onClick={()=>leave("choose")}>← {t("return")}</button>}
      <button disabled={busy} onClick={()=>leave("home")}>⌂ {t("home")}</button>
      <strong>{t("basket")}</strong>
      <button onClick={()=>audio.speak(message)}>🔊 {t("repeat")}</button>
    </header>
    {audio.unavailable&&<p role="status">{t("soundError")}</p>}
    <h2 tabIndex={-1} ref={heading} aria-live="polite">{message}</h2>
    {retry?<button disabled={busy} onClick={()=>leave(retry.action,retry.payload)}>{t("retry")}</button>:
    !game?<div className="sort-pairs">
      {(preview||config.enabled)&&config.pairs.slice().sort().map(pair=><article key={pair}>
        <button onClick={()=>begin(pair)}>
          <span className="sort-examples">{[pair*2,pair*2+1].map(c=>picture(defaults.find(x=>x.category===c)))}</span>
          {l(pairs[pair])}<span className="sort-action">▶ {t("start")}</span>
        </button>{speaker(l(pairs[pair]))}
      </article>)}
    </div>:<>
      {done?<div className="sort-award"><Tile picture="covers:14" label={t("good")} language={language}/></div>:<>
        <div className="rec-progress"><progress aria-label={t("basket")} value={index+Number(accepted)} max={game.deck.length}/> {index+Number(accepted)} / {game.deck.length}</div>
        <button className="sort-piece" ref={object} key={item.id} onClick={()=>clip?.url?audio.playElement(new Audio(clip.url),l(item.name),undefined,()=>audio.speak(l(item.name))):audio.speak(l(item.name))}>
          {picture(item)} 🔊 {l(item.name)}
        </button>
      </>}
      <div className="sort-bins" style={{"--bins":game.bins.length}}>
        {game.bins.map((c,i)=>{
          const hit=!done&&item.category===c;
          const inside=sorted.filter(x=>x.category===c);
          const example=defaults.find(x=>x.category===c&&x.id!==item.id);
          return <article key={c} className={hit&&(accepted||feedback==="hint")?"sort-highlight":""}>
            <button className="sort-bin" disabled={done||busy||accepted} onClick={e=>choose(c,e.currentTarget)}>
              <strong>{hit&&accepted?"✓ ":hit&&feedback==="hint"?"☞ ":""}{l(groups[c])}</strong>
              <span className="sort-illustration">
                <Tile picture="wild:15" label="" language={language}/>
                <span className="sort-rim">{inside.length?inside.map(picture):done?null:picture(example)}</span>
              </span>
              {!done&&<span className="sort-action">{hit&&accepted?"✓":t("put")}</span>}
            </button>
            {speaker(l(groups[c]))}
          </article>;
        })}
      </div>
      <div className="rec-bar">
        {done?<><button className="rec-primary" onClick={()=>begin(game.pair)}>↻ {t("play")}</button>
          <button onClick={()=>leave("choose")}>{t("another")}</button><button onClick={onBack}>{t("back")}</button></>:
          accepted?<button className="rec-primary" disabled={busy} onClick={advance}>{t("next")} →</button>:
          <><button disabled={busy} onClick={hint}>💡 {t("hint")}</button><button disabled={busy} onClick={advance}>{t("skip")} →</button></>}
      </div>
    </>}
  </section>;
}
