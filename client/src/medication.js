// Interpret the same local wall-clock schedule as the patient alarm.
const dayKey = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"),
  String(date.getDate()).padStart(2,"0")].join("-");

export function medicationWeeks({today,records}) {
  const weeks = [0,1].map(()=>({completed:0, missed:0}));
  const missed = new Map();
  for (const row of records) {
    const age = (Date.parse(today)-Date.parse(row.day))/86400000;
    if (!Number.isInteger(age) || age<0 || age>=14 || !["completed","missed"].includes(row.status)) continue;
    weeks[Math.floor(age/7)][row.status]++;
    if (age<7 && row.status==="missed") {
      const key=JSON.stringify([row.id,row.title,row.time]);
      const group=missed.get(key) || {...row,count:0};
      group.count++;
      missed.set(key,group);
    }
  }
  return {weeks,repeated:[...missed.values()].filter(r=>r.count>=2)};
}

export function medicationView(items, done, now=new Date()) {
  const upcoming=[], history=[];
  for(const item of items) {
    if(!item.active || item.type!=="medicine" || item.caregiverConfigured!==true ||
      !item.title?.trim() || !item.description?.trim() || !/^([01]\d|2[0-3]):[0-5]\d$/.test(item.scheduledTime)) continue;
    const matches = day => item.recurrence==="daily" ||
      (item.recurrence==="once" && dayKey(day)===item.scheduledDate?.slice(0,10)) ||
      (item.recurrence==="weekly" && item.daysOfWeek?.includes(day.getDay()));
    const records = new Map();
    for(const row of item.medicationRecords || []) {
      if(row.id===item._id && row.title===item.title && row.time===item.scheduledTime &&
        ["completed","missed"].includes(row.status)) records.set(row.day,row.status);
    }
    if(item.recurrence==="once" && item.scheduledDate) {
      const at=new Date(item.scheduledDate.slice(0,10)+"T"+item.scheduledTime);
      if(at>now) {upcoming.push({item,at});continue;}
    }
    for(let offset=-13;offset<=7;offset++) {
      const date=new Date(now);
      date.setDate(date.getDate()+offset);
      const day=dayKey(date);
      if(!matches(date)) continue;
      const at=new Date(day+"T"+item.scheduledTime);
      const key=item._id+"-"+day+"-"+item.scheduledTime;
      const status=done.has(key) ? "completed" : records.get(day);
      if(at<=now && status) history.push({item,at,status});
      if(at>now && !status) {upcoming.push({item,at});break;}
    }
  }
  return {upcoming:upcoming.sort((a,b)=>a.at-b.at),history:history.sort((a,b)=>b.at-a.at)};
}

// Exact intents only. Never interpret a dosage or infer medication consumption.
export const commands = {
  upcoming:["next reminder","next medicine reminder","upcoming medication reminders","when is my next medicine reminder",
    "తదుపరి రిమైండర్","తదుపరి మందు రిమైండర్","తర్వాతి మందు రిమైండర్ ఎప్పుడు",
    "अगला रिमाइंडर","अगली दवा का रिमाइंडर","अगली दवा का रिमाइंडर कब है"],
  history:["reminder status","medication reminder status","completed reminders","reminder history",
    "రిమైండర్ స్థితి","మందుల రిమైండర్ స్థితి","పూర్తయిన రిమైండర్లు",
    "रिमाइंडर की स्थिति","दवा रिमाइंडर की स्थिति","पूरे हुए रिमाइंडर"]
};
export function medicationIntent(text) {
  const phrase=String(text).trim().toLowerCase().replace(/[.?!।]+$/u,"").trim();
  return Object.keys(commands).find(intent=>commands[intent].includes(phrase));
}
