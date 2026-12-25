import PatientBack from "./PatientBack";
import {useState} from "react";
import {pick} from "../safety/words";
import {HomeSettings} from "../safety/CaregiverJourney";
import {getUIText} from "../uiTranslations";
import {useMindResource} from "./mindActivityServices";
import {ResourceState} from "./MindActivityUI";
import MindActivityManager from "./MindActivityManager";
import CaregiverEmergencyAlerts from "./CaregiverEmergencyAlerts";
import {PatientSchedule} from "./ReminderManager";
import {WorkspaceIcon} from "./WorkspaceShell";


export default function SelfCare({patientId, language, onBack, onProfile, initial}) {
  const [tab, select] = useState(initial);
  const resource = useMindResource("/api/patients/" + patientId);
  const patient = resource.data?.patient;
  const l = (...args) => pick(language,...args);
  const t = key => getUIText(language,key);
  const tabs = [
    ["activities","brain",t("cognitiveActivities")],
    ["reminders","bell",t("reminders")],
    ["safety","shield",l("Home & safety","ఇల్లు, భద్రత","घर और सुरक्षा")],
    ["profile","person",t("profile")]
  ];
  return <main className="self-care" data-admin="self">
    <header><PatientBack className="workspace-outline" onClick={onBack}>← {t("back")}</PatientBack>
      <h1>{l("Manage my care","నా సంరక్షణ","मेरी देखभाल")}</h1>
    </header>
    <nav aria-label={t("profile")}>{tabs.map(([key,icon,label])=>
      <button key={key} aria-pressed={key===tab} onClick={()=>key==="profile"?onProfile():select(key)}>
        <WorkspaceIcon name={icon}/>{label}
      </button>)}</nav>
    {!patient ? <ResourceState resource={resource} language={language}/> :
      tab==="activities" ? <MindActivityManager self patientId={patientId} language={language}/> :
      tab==="reminders" ? <PatientSchedule patient={patient} language={language}/> :
      <section className="self-safety">
        <p>{l("Set your home and safe zone here. Only connected caregivers receive caregiver alerts.",
          "ఇక్కడ మీ ఇల్లు, సురక్షిత ప్రాంతాన్ని సెట్ చేయండి. కనెక్ట్ అయిన సంరక్షకులకే హెచ్చరికలు అందుతాయి.",
          "अपना घर और सुरक्षित क्षेत्र तय करें। देखभालकर्ता अलर्ट केवल जुड़े हुए देखभालकर्ताओं को मिलेंगे।")}</p>
        <HomeSettings id={patientId} language={language}/>
        <CaregiverEmergencyAlerts self patient={patient} language={language} onZoneSaved={resource.reload}/>
      </section>}
  </main>;
}
