const test = require("node:test");
const assert = require("node:assert/strict");
const push = require("../services/androidPush");
test("caregiver mobile notifications only cover wandering and its cancellation",()=>{
  for(const kind of ["message","call","cancel","schedule","wander","resolved"]){
    assert.equal(push.allowed("patient",kind),true);
    assert.equal(push.allowed("caregiver",kind),["wander","resolved"].includes(kind));
    assert.equal(push.allowed("unknown",kind),false);
  }
  assert.equal(push.allowed("patient","unknown"),false);
});
test("an offline invitation can only be resumed by the intended connected patient and expires on rejection",async t=>{
  process.env.JWT_SECRET ||= "local-test";
  const {setupSocketServer}=require("../sockets/socketServer");
  const links=require("../models/CaregiverPatientConnection");
  const User=require("../models/User");
  const caregiver="a".repeat(24), patient="b".repeat(24), recipient="c".repeat(24);
  t.mock.method(links,"find",()=>({select:async()=>[]}));
  t.mock.method(links,"exists",async()=>true);
  t.mock.method(User,"findOne",q=>({select:async()=>({_id:q.role==="caregiver"?caregiver:recipient})}));
  t.mock.method(require("../models/Patient"),"findById",()=>({select:async()=>({name:"Test"})}));
  const history=[];
  t.mock.method(require("../models/ElderMessage"),"create",async row=>history.push(row));
  const sent=[];
  t.mock.method(push,"send",async(ids,data)=>{sent.push(data);return true;});
  let connect;
  setupSocketServer({use(){},on(_,f){connect=f;},sockets:{adapter:{rooms:new Map()}},to(){return {emit(){}};}});
  async function client(id,role){
    const actions={};
    await connect({id,userId:id,connected:true,user:{_id:id,role,patientId:patient},join(){},on(k,f){actions[k]=f;}});
    return async(k,data)=>{let result;await actions["elder-call-"+k](data,r=>result=r);return result;};
  }
  const from=await client(caregiver,"caregiver"), to=await client(recipient,"patient");
  const other=await client("d".repeat(24),"patient");
  assert.equal((await from("request",{targetPatientId:patient,mode:"video"})).ok,true);
  const inviteId=sent[0].id;
  assert.equal((await other("resume",{inviteId})).ok,false);
  assert.equal((await to("resume",{inviteId})).invite.mode,"video");
  await to("rejected",{inviteId,targetPatientId:"caregiver-"+caregiver});
  assert.equal((await to("resume",{inviteId})).ok,false);
  assert.equal(sent[1].kind,"cancel");
  assert.deepEqual(history,[{senderCaregiverId:caregiver,receiverPatientId:patient,
    type:"call",call:{mode:"video",outcome:"missed"}}]);
  await from("request",{targetPatientId:patient,mode:"audio"});
  await to("accepted",{targetPatientId:"caregiver-"+caregiver,inviteId:sent[2].id});
  await from("ended",{targetPatientId:patient});
  assert.equal(history.length,2);
  assert.deepEqual(history[1].call,{mode:"audio",outcome:"answered"});
  await to("request",{targetPatientId:"caregiver-"+caregiver,mode:"video"});
  assert.deepEqual(history[2],{senderPatientId:patient,receiverCaregiverId:caregiver,
    type:"call",call:{mode:"video",outcome:"missed"}});
});
