import words from "./words.js";
import {catalog} from "./catalog.js";

// Only built-in text is included in the recording inventory.
const te=key=>words[key][1];
export const recordings=new Map();
function add(file,text){ recordings.set(text.trim(),file); }
for(const key of ["oModes","first","again","done","empty"]) add(key,te(key));
add("choose",te("safe")+" "+te("choose"));
add("emptyKitchen",te("safe")+" "+te("empty"));
add("food",te("kitchen")+". "+te("food"));
add("things",te("objects")+". "+te("things"));
for(const item of catalog){
  const id=item.id, name=item.name[1];
  add(id,name);
  if(item.steps){
    add(id+"-modes",te("safe")+" "+name+". "+te("kModes"));
    add(id+"-done",te("done")+" "+name);
    item.steps.forEach(({name:[,step]},i)=>{
      add(id+"-"+i,step);
      if(i<item.steps.length-1)add(id+"-"+i+"-after",step+". "+te("after"));
      add(id+"-"+i+"-good",te("good")+" "+step+". "+te("next"));
    });
  }else{
    const use=item.purpose[1];
    add(id+"-learn",name+". "+use);
    add(id+"-find",te("find")+name);
    add(id+"-use",use+". "+te("use"));
    add(id+"-good",te("good")+" "+name+". "+te("next"));
  }
}
import {routineText,periods,steps,cue} from "../components/dailyRoutineContent.js";
for(const [k,v] of Object.entries(routineText))add("day-"+k,v[1]);
periods.forEach((v,i)=>add("day-period"+i,v[1]));
steps.forEach((_,i)=>{
  for(const kind of ["order","next","hint"])add("day-"+kind+i,cue(i,kind)[1]);
});
import {homeCopy} from "../safety/homeWords.js";
for(const [k,,te] of homeCopy)add("home-"+k+(["navigate","quickVoice"].includes(k)?"-maps":""),te);
import {labels,groups,pairs,defaults,phrases} from "./basketCatalog.js";
add("basket-dashboard",labels.basket[1]+". "+labels.sortHelp[1]);
for(const [k,v] of Object.entries(labels))add("basket-"+k,v[1]);
[...groups,...pairs].forEach((v,i)=>add("basket-label"+i,v[1]));
for(const item of defaults){
  if(!recordings.has(item.name[1]))add(item.id,item.name[1]);
  for(const [k,v] of Object.entries(phrases(item)))add(item.id+"-"+k,v[1]);
}

import { activityExplanations, dashboardTitles, openingInstructions } from "../components/activityPrompts.js";
for (const [id, explanation] of Object.entries(activityExplanations)) {
  add("activity-" + id, dashboardTitles[id][1] + ". " + explanation[1]);
}
for (const [id, instruction] of Object.entries(openingInstructions)) {
  add("activity-start-" + id, instruction[1]);
}
