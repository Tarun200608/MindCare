const {test}=require("node:test");
const assert=require("node:assert/strict");
const express=require("express");
const jwt=require("jsonwebtoken");
const Reminder=require("../models/Reminder");
const Log=require("../models/ReminderLog");
const {recordMissed}=require("../services/missedReminder");
const {medicationView,medicationWeeks,medicationIntent}=require("../../client/src/medication.js");

test("caregiver schedule, patient offline replay, deduplication, missed trend and authorization",async t=>{
  const app=express();
  app.use(express.json());
  app.use(require("../routes/reminderRoutes"));
  const server=app.listen(0,"127.0.0.1");
  await new Promise(resolve=>server.once("listening",resolve));
  t.after(()=>server.close());
  const patientId="0123456789abcdef01234567";
  const logs=[];
  let saved;
  t.mock.method(require("../models/User"),"findById",async role=>({_id:role,role,patientId}));
  t.mock.method(require("../models/CaregiverPatientConnection"),"findOne",async q=>q.patientId===patientId?{}:null);
  t.mock.method(Reminder,"create",async data=>saved=new Reminder({...data,createdBy:undefined,createdAt:new Date(Date.now()-15*86400000)}));
  t.mock.method(Reminder,"findById",async()=>saved);
  t.mock.method(Reminder,"findByIdAndUpdate",async(id,update)=>Object.assign(saved,update.$set));
  t.mock.method(Reminder,"find",()=>({sort:async()=>[saved],then:resolve=>resolve([saved])}));
  const find=q=>logs.find(r=>+r.scheduledFor===+q.scheduledFor && String(r.reminderId)===String(q.reminderId));
  t.mock.method(Log,"findOne",async q=>find(q));
  t.mock.method(Log,"create",async row=>{logs.push(row);return row;});
  t.mock.method(Log,"findOneAndUpdate",async(q,row)=>find(q)?Object.assign(find(q),row):Log.create(row));
  t.mock.method(Log,"find",q=>({
    populate(){return this;},select(){return this;},sort(){return this;},limit:n=>logs.slice(0,n),
    lean:()=>logs.filter(r=>r.patientId==q.patientId && r.reminderType===q.reminderType &&
      r.caregiverConfigured===q.caregiverConfigured && r.scheduledFor>=q.scheduledFor.$gte && r.scheduledFor<=q.scheduledFor.$lte)
  }));
  async function request(role,path,body,method=body?"POST":"GET",expected=200) {
    const token=jwt.sign({role,userId:role},require("../config/jwtSecret"));
    const headers={Authorization:"Bearer "+token};
    if(body && !(body instanceof FormData)) { headers["Content-Type"]="application/json";body=JSON.stringify(body); }
    const response=await fetch("http://127.0.0.1:"+server.address().port+"/"+path,{headers,body,method});
    const data=await response.json();
    assert.equal(response.status,expected,JSON.stringify(data));
    return data;
  }
  const fields={patientId,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,title:"Test item",description:"Recorded instructions",type:"medicine",recurrence:"daily",scheduledTime:"12:00"};
  const form=new FormData();
  form.append("details",JSON.stringify(fields));
  form.append("voice",new Blob(["RIFF1234WAVEtest"],{type:"audio/wav"}),"clip.wav");
  form.append("image",new Blob([Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=","base64")],{type:"image/png"}),"item.png");
  const {reminder}=await request("caregiver","",form,"POST",201);
  assert.ok(reminder.caregiverConfigured && reminder.hasVoice && reminder.hasImage);
  assert.equal(reminder.voice,undefined);
  const schedule=async()=>(await request("patient",patientId+"?medication=1")).reminders;
  const items=await schedule();
  assert.equal(items[0].description,fields.description);
  const day=n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10);
  const key=reminder._id+"-"+day(2)+"-12:00";
  const now=new Date(day(2)+"T12:01");
  assert.equal(medicationView(items,new Set([key]),now).history[0].status,"completed");
  for(const n of [2,3,4,10]) {
    const at=new Date(day(n)+"T12:00");
    await recordMissed(saved,at,new Date(+at+360000),async()=>{});
  }
  const replay={occurrence:day(2),scheduledTime:"12:00",completedAt:now.toISOString()};
  for(let i=0;i<2;i++) await request("patient",reminder._id+"/complete",replay);
  assert.equal(logs.length,4);
  assert.equal(medicationView(await schedule(),new Set(),now).history[0].status,"completed");
  await request("caregiver","other/adherence?medication=1",null,"GET",403);
  logs.push({...logs[0],reminderType:"hydration"});
  const result=await request("caregiver",patientId+"/adherence?medication=1");
  const {weeks,repeated}=medicationWeeks(result.medication);
  assert.equal(weeks[0].completed,1);
  assert.equal(weeks[1].missed,1);
  assert.ok(repeated[0].count>=2);
  await request("patient",reminder._id,{...fields,caregiverConfigured:true},"PUT");
  assert.equal(saved.caregiverConfigured,false);
  assert.deepEqual(medicationView(await schedule(),new Set()),{upcoming:[],history:[]});
});

test("voice intents only answer supported schedule and history questions",()=>{
  for(const q of ["Next reminder","తదుపరి రిమైండర్","अगला रिमाइंडर"]) assert.equal(medicationIntent(q),"upcoming");
  for(const q of ["Reminder status","రిమైండర్ స్థితి","रिमाइंडर की स्थिति"]) assert.equal(medicationIntent(q),"history");
  for(const q of ["Next reminder and double dose","Did I take it?","మోతాదు","दवा कितनी लूं",""]) assert.equal(medicationIntent(q),undefined);
  const med={_id:"m",type:"medicine",title:"Example",description:"Test",active:true,caregiverConfigured:true,scheduledTime:"13:00"};
  const {upcoming}=medicationView([{...med,recurrence:"weekly",daysOfWeek:[1]},{...med,recurrence:"once",scheduledDate:"2027-01-12"},
    {...med,caregiverConfigured:false,recurrence:"daily"}],new Set(),new Date("2026-12-25T13:01"));
  assert.deepEqual(upcoming.map(r=>r.at.getDate()),[28,12]);
});

test("India schedule uses the same instant for offline replay and missed detection on a UTC host",()=>{
  const {dueOccurrence, medicationInstant,zonedDay}=require("../services/reminderScheduler");
  const med={caregiverConfigured:true,timeZone:"Asia/Kolkata",recurrence:"weekly",daysOfWeek:[5],scheduledTime:"00:10"};
  const at=dueOccurrence(med,new Date("2026-12-24T18:47:00Z"));
  assert.equal(at.toISOString(),"2026-12-24T18:40:00.000Z");
  assert.equal(zonedDay(at,med.timeZone),"2026-12-25");
  assert.deepEqual(at,medicationInstant("2026-12-25","00:10",med.timeZone));
  assert.equal(dueOccurrence(med,new Date("2026-12-26T15:00:00Z")),null);
});
