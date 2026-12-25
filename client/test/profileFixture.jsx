import {createRoot} from "react-dom/client";
import {usePatientProfile} from "../src/usePatientProfile";
import PatientLauncher from "../src/components/PatientLauncher";
import PatientProfile from "../src/components/PatientProfile";

const root=createRoot(document.body.appendChild(document.createElement("div")));
function Example({id}) {
  const profile=usePatientProfile(id,true);
  const emergency={confirm:"Call",shortTitle:"Emergency",onSetup:()=>{window.dialog="setup";}};
  return <>
    <PatientLauncher items={[]} emergency={emergency} phone={profile.phone}/>
    <PatientProfile key={id} profile={profile} onBack={()=>{}}/>
  </>;
}
export function login(id) {
  localStorage.setItem("mindset_ner_token","fixture-"+id);
  localStorage.setItem("mindset_ner_user",JSON.stringify({patientId:id,id,role:"patient"}));
  root.render(<Example id={id}/>);
}
