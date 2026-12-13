import {useState,useRef} from "react";
import {mindFetch,patientPath,useMindResource} from "../components/mindActivityServices";
import {localized} from "../components/mindActivityContent";
import {groups,pairs,settings} from "./basketCatalog";
import {categories as objectCategories,itemsFor} from "./catalog";
import {word} from "./words";
import Recall,{Tile,RecallState} from "./Recall";

const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,"0")).join("");
const part=()=>({name:["","",""],audio:["","",""],picture:"",key:uid()});
const languages=["English","తెలుగు","हिन्दी"];
export default function RecallManager({patientId,language,kind,difficulty}){
  const base=patientPath(patientId,"recall");
  const resource=useMindResource(base);
  const {data}=resource;
  const [draft,edit]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  const [preview,show]=useState(null);
  const files=useRef(new Map());
  const dialog=useRef();
  const t=k=>word(k,language),l=v=>localized(v,language);
  const basket=kind==="basket";
  const categories=basket?groups:objectCategories;
  const [options,setOptions]=useState(null);
  const kitchen=kind==="kitchen";
  if(!data||resource.error)return <RecallState resource={resource} language={language}/>;
  const config=options||data.basket||settings;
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
    form.append("details",JSON.stringify(draft));
    for(const p of [draft,...draft.steps]){
      for(const key of [p.picture,...p.audio])if(files.current.has(key))form.set(key,files.current.get(key));
    }
    request(draft.id,{method:"POST",body:form});
  }
  function open(item){
    files.current.clear();setError(false);
    edit(item?{...item,steps:item.steps.map(x=>({...x,key:uid()}))}:
      {...part(),id:uid(),kind,category:0,purpose:["","",""],steps:kitchen?[part(),part()]:[]});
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
      {languages.map((lang,i)=><div key={lang}>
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
    <h2>{t(kind)}</h2>
    {!draft?<>
      {basket&&<fieldset className="sort-admin" disabled={busy}>
        <label><input type="checkbox" checked={config.enabled} onChange={()=>setOptions({...config,enabled:!config.enabled})}/> {t("enabled")}</label>
        {pairs.map((p,i)=><label key={i}><input type="checkbox" checked={config.pairs.includes(i)} onChange={e=>setOptions({...config,pairs:e.target.checked?[...config.pairs,i]:config.pairs.filter(n=>n!==i)})}/> {l(p)}</label>)}
        <label>{t("count")}<select value={Math.min(config.count,[0,3,5,8][difficulty||data.difficulty])} onChange={e=>setOptions({...config,count:Number(e.target.value)})}>
          <option value="0">{t("auto")}</option>
          {Array.from({length:[0,3,5,8][difficulty||data.difficulty]},(_,i)=><option key={i}>{i+1}</option>)}
        </select></label>
        <button disabled={!config.pairs.length} onClick={()=>request("basket",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(config)})}>{t("save")}</button>
        <button disabled={!config.pairs.length} onClick={()=>{show("all");dialog.current.showModal();}}>{t("preview")}</button>
      </fieldset>}<button className="rec-primary" disabled={busy} onClick={()=>open()}>＋ {t("add")}</button>
      {list.map((item,i)=>{
        const enabled=!data.disabled.includes(item.id);
        return <article key={item.id}>
          {!kitchen&&item.category!==list[i-1]?.category&&<h3>{l(categories[item.category])}</h3>}
          <Tile picture={item.picture} id={item.id} patient={patientId} label={l(item.name)} language={language}/>
          <strong>{l(item.name)}</strong>
          <div className="rec-bar">
            <label><input type="checkbox" disabled={busy} checked={enabled} onChange={()=>request(item.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({enabled:!enabled})})}/> {t("enabled")}</label>
            <button onClick={()=>{show(item.id);dialog.current.showModal();}}>{t("preview")}</button>
            {item._id&&<><button disabled={busy} onClick={()=>open(item)}>{t("edit")}</button>
            <button disabled={busy} onClick={()=>window.confirm(t("remove")+" "+l(item.name))&&request(item.id,{method:"DELETE"})}>{t("remove")}</button></>}
          </div>
        </article>;
      })}
    </>:<form onSubmit={save}>
      <p>{t("limits")}</p>
      {!kitchen&&<label>{t("category")}<select value={draft.category} onChange={e=>edit({...draft,category:Number(e.target.value)})}>{categories.map((x,i)=><option key={i} value={i}>{l(x)}</option>)}</select></label>}
      {fields(draft)}
      {draft.steps.map(fields)}
      <div className="rec-bar">
        {kitchen&&draft.steps.length<10&&<button disabled={busy} type="button" onClick={()=>edit({...draft,steps:[...draft.steps,part()]})}>＋ {t("step")}</button>}
        <button type="submit" disabled={busy} className="rec-primary">{busy?t("loading"):t("save")}</button>
        <button type="button" disabled={busy} onClick={()=>edit(null)}>{t("exit")}</button>
      </div>
    </form>}
    {error&&<p role="alert">{t("saveError")} {t("limits")}</p>}
    <dialog ref={dialog} onClose={()=>show(null)}>
      {preview&&<Recall patientId={patientId} activity={kind} selected={preview} language={language} onBack={()=>dialog.current.close()}
        preview={{...data,difficulty:difficulty||data.difficulty,basket:config,disabled:data.disabled.filter(id=>id!==preview)}}/>}
    </dialog>
  </section>;
}
