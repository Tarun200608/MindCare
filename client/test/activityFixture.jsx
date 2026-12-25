import {createRoot} from "react-dom/client";
import Loved from "../src/components/FamilyFamiliarityTraining";
import Media from "../src/components/MindMediaActivities";
import Recall from "../src/recall/Recall";
import Routine from "../src/components/DailyRoutineRecall";
export * from "../src/activityOffline";
export {saveMindSession,mindFetch,recordEngagement} from "../src/components/mindActivityServices";

const root=createRoot(document.body.appendChild(document.createElement("div")));
export function render(activity,language="en-IN"){
  const Component={familyFamiliarity:Loved,music:Media,memoryLane:Media,kitchen:Recall,objects:Recall,routineRecall:Routine}[activity];
  root.render(<Component key={activity} activity={activity} patientId="one" language={language} onBack={()=>{}}/>);
}
