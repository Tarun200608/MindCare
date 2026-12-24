import ReminderImage from "./ReminderImage";
import {useState} from "react";
import {WorkspaceIcon as Icon} from "./WorkspaceShell";
import {request} from "../safety/useSafety";
import {pick} from "../safety/words";
import "./PersonalReminder.css";

export default function PersonalReminder({patientId,language,t,getLabel}){
  const [image,setImage]=useState();
  const [open,setOpen]=useState(false);
  const [repeat,setRepeat]=useState("once");
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState("");
  const l=(...values)=>pick(language,...values);
  const add=l("Add reminder","రిమైండర్ జోడించండి","रिमाइंडर जोड़ें");
  const today=new Date().toLocaleDateString("en-CA");
  function toggle(){
    setNotice("");
    setRepeat("once");
    setImage(undefined);
    setOpen(!open);
  }
  async function save(e){
    e.preventDefault();
    if(saving)return;
    const values=Object.fromEntries(new FormData(e.currentTarget));
    values.title=values.title.trim();
    if(!values.title){setNotice(t("titleAndCompleteTimeRequired"));return;}
    if(repeat==="once" && new Date(values.scheduledDate+"T"+values.scheduledTime)<=new Date()){
      setNotice(l("Choose a future date and time.","రాబోయే తేదీ, సమయం ఎంచుకోండి.","आगे की तारीख और समय चुनें।"));
      return;
    }
    setSaving(true);
    setNotice("");
    try{
      const details={
        patientId,type:values.type,title:values.title,description:values.description.trim(),
        scheduledTime:values.scheduledTime,recurrence:repeat,
        scheduledDate:repeat==="once"?new Date(values.scheduledDate+"T00:00:00").toISOString():null,
        daysOfWeek:repeat==="weekly"?[Number(values.weekday)]:[]
      };
      let body=details;
      if(image){
        body=new FormData();
        body.append("details",JSON.stringify(details));
        body.append("image",image);
      }
      const {reminder}=await request("reminders",body);
      setImage(undefined);
      setOpen(false);
      setNotice(l("Reminder added.","రిమైండర్ జోడించబడింది.","रिमाइंडर जुड़ गया।"));
      window.dispatchEvent(new CustomEvent("mindset-ner:personal-reminder",{detail:reminder}));
    }catch{
      setNotice(l("Could not save. Check your connection and try again.","సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి.","सेव नहीं हुआ। फिर कोशिश करें।"));
    }finally{setSaving(false);}
  }
  return <section className="personal-reminder">
    {!open && <button type="button" onClick={toggle}><Icon name="plus"/>{add}</button>}
    {open && <form onSubmit={save}>
      <h2>{add}</h2>
      <fieldset disabled={saving}>
        <label>{t("title")}<input name="title" required maxLength={120} autoFocus/></label>
        <label>{t("reminderType")}<select name="type">
          {["daily_activity","hydration","appointment","medicine"].map(type=><option key={type} value={type}>{getLabel(type)}</option>)}
        </select></label>
        <label>{t("time")}<input name="scheduledTime" type="time" required/></label>
        <label>{t("repeat")}<select value={repeat} onChange={e=>{setRepeat(e.target.value);setNotice("");}}>
          <option value="once">{t("once")}</option><option value="daily">{t("everyDay")}</option><option value="weekly">{t("everyWeek")}</option>
        </select></label>
        {repeat==="once" && <label>{t("date")}<input name="scheduledDate" type="date" min={today} defaultValue={today} required/></label>}
        {repeat==="weekly" && <label>{l("Day of the week","వారం రోజు","सप्ताह का दिन")}<select name="weekday" defaultValue={new Date().getDay()}>
          {Array.from({length:7},(_,i)=><option key={i} value={i}>{new Date(2026,0,4+i).toLocaleDateString(language,{weekday:"long"})}</option>)}
        </select></label>}
        <label>{t("description")} ({t("optional")})<input name="description" maxLength={500}/></label>
        <ReminderImage language={language} value={image} onChange={setImage}/>
      </fieldset>
      <button type="submit" disabled={saving}><Icon name="check"/>{saving?t("saving"):t("createReminder")}</button>
      <button type="button" disabled={saving} onClick={toggle}>{t("cancel")}</button>
    </form>}
    {notice && <p role={open?"alert":"status"}>{notice}</p>}
  </section>;
}
