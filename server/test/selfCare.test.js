const {test} = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Patient = require("../models/Patient");
const Content = require("../models/MindActivityContent");
const FamiliarPerson = require("../models/FamiliarPerson");
const Connection = require("../models/CaregiverPatientConnection");

test("patient editors are scoped to the account, regardless of caregiver status", async t => {
  const own = "1234567890abcdef12345678";
  const other = "2234567890abcdef12345678";
  const app = express();
  app.use(express.json());
  app.use("/mind", require("../routes/mindActivitiesRoutes"));
  app.use("/people", require("../routes/familiarPeopleRoutes"));
  app.use("/zones", require("../routes/wanderingRoutes"));
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => server.close());
  let role = "patient", connected = false;
  t.mock.method(User,"findById",()=>{
    const account = {role, patientId:own, _id:"owner"};
    return {...account,select:async()=>account};
  });
  t.mock.method(Connection,"findOne",async()=>connected ? {} : null);
  t.mock.method(Patient,"findByIdAndUpdate",async(id,update)=>{
    assert.equal(id,own);
    return {mindActivities:update.$set};
  });
  t.mock.method(Patient,"updateOne",async query=>assert.equal(query._id,own));
  t.mock.method(Patient,"findOneAndUpdate",async query=>{
    assert.equal(query._id,own);
    return {_id:own,safeZone:{enabled:false}};
  });
  t.mock.method(Content,"deleteOne",async query=>{
    assert.equal(query.patientId,own);
    return {deletedCount:1};
  });
  t.mock.method(FamiliarPerson,"findById",async id=>({patientId:id,save:async()=>assert.equal(id,own)}));
  const send = (path,method,body) => fetch("http://127.0.0.1:"+server.address().port+path,{
    method,body:JSON.stringify(body),headers:{"Content-Type":"application/json",Authorization:"Bearer "+
      jwt.sign({role,userId:"owner"},require("../config/jwtSecret"))}
  });
  const settings = {difficulty:1, recognitionEnabled:true,routineSteps:[[0,1,2],[],[],[]]};
  for (connected of [false,true]) {
    for (const [path,method,body,status] of [
      ["/mind/ID/settings","PUT",settings,200],
      ["/mind/ID/recall/objects0","PATCH",{enabled:true},204],
      ["/mind/ID/content/"+other+"?manage=1","DELETE",undefined,204],
      ["/people/ID","DELETE",undefined,200],
      ["/zones/ID/safe-zone","PATCH",{enabled:false},200]
    ]) {
      assert.equal((await send(path.replace("ID",other),method,body)).status,403,path);
      assert.equal((await send(path.replace("ID",own),method,body)).status,status,path);
    }
  }
  assert.equal((await send("/mind/"+own+"/settings","PUT",{...settings,routineSteps:[[0,0,1],[],[],[]]})).status,400);
  role="caregiver";
  connected=false;
  assert.equal((await send("/mind/"+own+"/settings","PUT",settings)).status,403);
  connected=true;
  assert.equal((await send("/mind/"+own+"/settings","PUT",settings)).status,200);
});
