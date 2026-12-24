import {useState,useRef} from "react";
import {mindFetch,patientPath,useMindResource} from "../components/mindActivityServices";
import {localized} from "../components/mindActivityContent";
import {categories as objectCategories,itemsFor} from "./catalog";
import {word} from "./words";
import Recall,{Tile,RecallState} from "./Recall";

const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,"0")).join("");
const part=()=>({name:["","",""],audio:["","",""],picture:"",key:uid()});
const languages=["English","తెలుగు","हिन्दी"];
export default function RecallManager({patientId,language,kind,difficulty,self=false}){
  const base=patientPath(patientId,"recall");
  const resource=useMindResource(base+"?manage=1");
  const {data}=resource;
  const primary=language==="te-IN"?1:language==="hi-IN"?2:0;
  const kitchen=kind==="kitchen";
  const blank=()=>({...part(),id:uid(),kind,category:0,purpose:["","",""],steps:kitchen?[part(),part()]:[]});
  const [draft,setDraft]=useState(blank);
  const [dirty,setDirty]=useState(false);
  const edit=value=>{setDraft(value || blank());setDirty(Boolean(value));};
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  const [preview,show]=useState(null);
  const files=useRef(new Map());
  const dialog=useRef();
  const editor=useRef();
  const t=k=>word(k,language),l=v=>localized(v,language);
  if(!data||resource.error)return <RecallState resource={resource} language={language}/>;
  const list=itemsFor(data,kind,true).sort((a,b)=>a.category-b.category);
  const request=async(id,options)=>{
    if(busy)return;
    setBusy(true);setError(false);
    try{
      await mindFetch(base+"/"+id,options);
      edit(null);files.current.clear();resource.reload();
    }catch{setError(true);}
    finally{setBusy(false);}
  };
  function save(e){
    e.preventDefault();
    const form=new FormData();
    const fill = values => values.map(value=>value.trim() || values[primary]);
    const details = self ? {...draft, name:fill(draft.name),
      purpose: kitchen ? undefined : fill(draft.purpose),
      steps:draft.steps.map(step=>({...step,name:fill(step.name)}))} : draft;
    form.append("details",JSON.stringify(details));
    for(const p of [draft,...draft.steps]){
      for(const key of [p.picture,...p.audio])if(files.current.has(key))form.set(key,files.current.get(key));
    }
    request(draft.id,{method:"POST",body:form});
  }
  function open(item){
    editor.current?.scrollIntoView({block:"start"});
    files.current.clear();setError(false);
    edit({...item,steps:item.steps.map(x=>({...x,key:uid()}))});
  }
  function fields(p,index){
    const change=patch=>edit(index==null?{...draft,...patch}:{...draft,steps:draft.steps.map((x,i)=>i===index?{...p,...patch}:x)});
    const replace=(key,i,val)=>change({[key]:p[key].map((x,j)=>j===i?val:x)});
    function upload(e,i){
      const file=e.target.files[0];
      if(!file)return;
      if(file.size>3145728){e.target.value="";setError(true);return;}
      const key=uid();files.current.set(key,file);
      if(i==null)change({picture:key});else replace("audio",i,key);
    }
    const shift=delta=>{
      const steps=[...draft.steps];
      steps.splice(index+delta,0,...steps.splice(index,1));edit({...draft,steps});
    };
    return <fieldset key={p.key||draft.id} disabled={busy}>
      {index!=null&&<legend>{t("step")} {index+1}</legend>}
      {p.picture&&!files.current.has(p.picture)&&<Tile picture={p.picture} patient={patientId} id={draft.id} language={language} label={l(p.name)}/>}
      <label>{t("photo")}<input type="file" required={!p.picture} accept="image/png,image/jpeg,image/webp" onChange={e=>upload(e)}/></label>
      {languages.map((lang,i)=>self && i!==primary ? null : <div key={lang}>
        <label>{lang} · {t(index==null?"name":"step")}<input required maxLength={180} value={p.name[i]} onChange={e=>replace("name",i,e.target.value)}/></label>
        {kind==="objects"&&<label>{lang} · {t("purpose")}<input required maxLength={180} value={p.purpose[i]} onChange={e=>replace("purpose",i,e.target.value)}/></label>}
        <label>{lang} · {t("audio")} {p.audio[i]?"✓":""}<input type="file" accept="audio/*" onChange={e=>upload(e,i)}/></label>
        {p.audio[i]&&<button type="button" onClick={()=>replace("audio",i,"")}>{t("remove")}</button>}
      </div>)}
      {index!=null&&<div className="rec-bar">
        <button type="button" disabled={!index} onClick={()=>shift(-1)}>↑ {t("up")}</button>
        <button type="button" disabled={index===draft.steps.length-1} onClick={()=>shift(1)}>↓ {t("down")}</button>
        <button type="button" disabled={draft.steps.length<=2} onClick={()=>edit({...draft,steps:draft.steps.filter(x=>x!==p)})}>{t("remove")}</button>
      </div>}
    </fieldset>;
  }
  return <section className="admin-panel rec-admin">
    <div className="manage-columns">
    <section ref={editor} className="manage-box"><h3>{draft?._id ? t("edit") : t("add")} · {t(kind)}</h3>
    <form onSubmit={save}>
      <p>{t("limits")}</p>
      {!kitchen&&<label>{t("category")}<select value={draft.category} onChange={e=>edit({...draft,category:Number(e.target.value)})}>{objectCategories.map((x,i)=><option key={i} value={i}>{l(x)}</option>)}</select></label>}
      {fields(draft)}
      {draft.steps.map(fields)}
      <div className="rec-bar">
        {kitchen&&draft.steps.length<10&&<button disabled={busy} type="button" onClick={()=>edit({...draft,steps:[...draft.steps,part()]})}>＋ {t("step")}</button>}
        <button type="submit" disabled={busy} className="rec-primary">{busy?t("loading"):t("save")}</button>
        <button type="button" disabled={busy} onClick={()=>{files.current.clear();edit(null);setError(false);}}>{t("exit")}</button>
      </div>
    </form>
    {error&&<p role="alert">{t("saveError")} {t("limits")}</p>}
    </section>
    <section className="manage-box"><h3>{t(kind)} ({list.length})</h3>
    <div className="rec-library">
      {list.map((item,i)=>{
        const enabled=!data.disabled.includes(item.id);
        return <article key={item.id}>
          {!kitchen&&item.category!==list[i-1]?.category&&<h3>{l(objectCategories[item.category])}</h3>}
          <Tile picture={item.picture} id={item.id} patient={patientId} label={l(item.name)} language={language}/>
          <strong>{l(item.name)}</strong>
          <div className="rec-bar">
            <label><input type="checkbox" disabled={busy || dirty} checked={enabled} onChange={()=>request(item.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({enabled:!enabled})})}/> {t("enabled")}</label>
            <button onClick={()=>{show(item.id);dialog.current.showModal();}}>{t("preview")}</button>
            {item._id&&<><button disabled={busy || dirty} onClick={()=>open(item)}>{t("edit")}</button>
            <button disabled={busy || dirty} onClick={()=>window.confirm(t("remove")+" "+l(item.name))&&request(item.id,{method:"DELETE"})}>{t("remove")}</button></>}
          </div>
        </article>;
      })}
    </div></section></div>
    <dialog ref={dialog} onClose={()=>show(null)}>
      {preview&&<Recall patientId={patientId} activity={kind} selected={preview} language={language} onBack={()=>dialog.current.close()}
        preview={{...data,difficulty:difficulty||data.difficulty,disabled:data.disabled.filter(id=>id!==preview)}}/>}
    </dialog>
  </section>;
}
