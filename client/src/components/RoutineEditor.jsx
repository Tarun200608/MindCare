import {useState} from "react";
import {pick} from "../safety/words";
import {getUIText} from "../uiTranslations";
import {makeRoutine, periods, steps} from "./dailyRoutineContent";
import {localized} from "./mindActivityContent";
import {updateMindSettings, useMindResource} from "./mindActivityServices";
import {ResourceState} from "./MindActivityUI";

export default function RoutineEditor({patientId, language, settings}) {
  const reminders = useMindResource("/api/reminders/" + patientId);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const l = (...args) => pick(language, ...args);
  const t = key => getUIText(language, key);
  if (!settings.data) return <ResourceState resource={settings} language={language}/>;
  if (!reminders.data) return <ResourceState resource={reminders} language={language}/>;
  const current = draft || settings.data.settings || {};
  const difficulty = current.difficulty || 1;
  const rows = current.routineSteps || [[],[],[],[]];
  function change(fields) {
    setNotice("");
    setDraft({...current, ...fields});
  }
  const duplicate = rows.some(row => new Set(row).size !== row.length);
  async function save(event) {
    event.preventDefault();
    if (duplicate || busy) return;
    setBusy(true);
    setNotice("");
    try {
      await updateMindSettings(patientId, {difficulty, recognitionEnabled:current.recognitionEnabled !== false, routineSteps:rows});
      settings.reload();
      setDraft(null);
      setNotice(t("savedSuccessfully"));
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }
  return <form className="routine-editor" onSubmit={save}>
    <fieldset disabled={busy}>
      <label>{l("Activity difficulty","కార్యకలాప స్థాయి","गतिविधि का स्तर")}
        <select value={difficulty} onChange={e=>change({difficulty:Number(e.target.value)})}>
          {[1,2,3].map(level=><option key={level} value={level}>{level}</option>)}
        </select>
      </label>
      <label><input type="checkbox" checked={current.recognitionEnabled !== false}
        onChange={e=>change({recognitionEnabled:e.target.checked})}/>
        {l("Enable recognition practice in My Loved Ones","గుర్తింపు సాధనను ప్రారంభించండి","पहचान का अभ्यास चालू करें")}
      </label>
      <p>{l("Choose the steps in order. Automatic uses your reminders. Level 3 uses longer routines.","దశలను క్రమంలో ఎంచుకోండి. ఆటోమేటిక్ మీ రిమైండర్లను ఉపయోగిస్తుంది.","क्रम से चरण चुनें। स्वचालित विकल्प आपके रिमाइंडर का उपयोग करता है।")}</p>
      <div className="admin-routines">
        {periods.map((period,i)=>{
          const sequence = makeRoutine(i,difficulty,reminders.data.reminders,rows).sequence;
          const setRow = next => change({routineSteps:rows.map((row,index)=>index===i?next:row)});
          return <article key={i} className="manage-box">
            <h3>{localized(period,language)}</h3>
            <div>{sequence.map((id,index)=><label key={index}>{index+1}
              <select value={id} aria-label={localized(period,language)+" "+(index+1)}
                onChange={e=>setRow(sequence.map((step,j)=>j===index?Number(e.target.value):step))}>
                {steps.map((step,k)=><option value={k} key={k}>{localized(step,language)}</option>)}
              </select>
            </label>)}
            <button type="button" disabled={!rows[i].length} onClick={()=>setRow([])}>
              {l("Automatic","ఆటోమేటిక్","स्वचालित")}
            </button></div>
          </article>;
        })}
      </div>
      {duplicate && <p role="alert">{l("Choose different steps within each routine.","వేర్వేరు దశలను ఎంచుకోండి.","अलग-अलग चरण चुनें।")}</p>}
      <button className="workspace-primary" disabled={duplicate || !draft}>{t("saveChanges")}</button>
      <p role="status">{notice}</p>
    </fieldset>
  </form>;
}
