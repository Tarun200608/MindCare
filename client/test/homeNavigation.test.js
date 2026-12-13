import test from "node:test";
import assert from "node:assert/strict";
import {atHome,homeRoute} from "../src/safety/homeNavigation.js";
const now=100000;
const home={latitude:17,longitude:83,independent:true};
const fix={timestamp:now,coords:{latitude:17.001,longitude:83.01,accuracy:7}};
test("Maps receives only the saved destination and chooses the origin",()=>{
  const url=new URL(homeRoute(home).url);
  assert.equal(url.searchParams.has("origin"),false);
  assert.equal(url.searchParams.get("destination"),"17,83");
  assert.equal(url.searchParams.has("travelmode"),false);
  assert.equal(url.searchParams.has("dir_action"),false);
  for(const invalid of [null,{...home,independent:false},{...home,latitude:91},{...home,longitude:null}])
    assert.ok(homeRoute(invalid).error);
});
test("untrusted fixes cannot be used for arrival",()=>{
  for(const invalid of [null,{...fix,timestamp:now-31000},{...fix,timestamp:now+10000},
    ...[0,75,Infinity,null].map(accuracy=>({...fix,coords:{...home,accuracy}}))]){

    assert.equal(atHome(invalid,home,now),false);
  }
});
test("inside the safe zone is distinct from reaching the saved home",()=>{
  const near=latitude=>atHome({...fix,coords:{latitude,longitude:83,accuracy:8}},home,now);
  assert.equal(near(17.0005),false);
  assert.equal(near(17.00015),false);
  assert.equal(near(17),true);
});
