function metres(a,b) {
  const rad = Math.PI/180;
  const h = Math.sin((a.latitude-b.latitude)*rad/2)**2 +
    Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin((a.longitude-b.longitude)*rad/2)**2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1,h)));
}

function valid(point) {
  return Number.isFinite(point?.latitude) && Math.abs(point.latitude)<=90 &&
    Number.isFinite(point.longitude) && Math.abs(point.longitude)<=180;
}

function deviation(point, line) {
  const x = 111320*Math.cos(point.latitude*Math.PI/180);
  let nearest = Infinity;
  for (let i=1; i<line.length; i++) {
    const [lat,lon] = line[i-1];
    const dx=(line[i][1]-lon)*x, dy=(line[i][0]-lat)*111320;
    const px=(point.longitude-lon)*x, py=(point.latitude-lat)*111320;
    const fraction=Math.min(1,Math.max(0,(px*dx+py*dy)/(dx*dx+dy*dy || 1)));
    nearest=Math.min(nearest,Math.hypot(px-fraction*dx,py-fraction*dy));
  }
  return nearest;
}

// Valhalla's pedestrian costing and OSRM response format. Reject unsupported
// maneuvers instead of converting arbitrary text to a walking instruction.
function parseRoute(data, location, home) {
  const route = data?.routes?.[0];
  const coords = route?.geometry?.coordinates;
  const steps = route?.legs?.[0]?.steps;
  if (data?.code !== "Ok" || !Array.isArray(coords) || coords.length < 2 || coords.length > 30000 ||
      !Array.isArray(steps) || steps.length < 2 || steps.at(-1).maneuver?.type !== "arrive" ||
      ![route.distance,route.duration].every(n=>Number.isFinite(n) && n>0)) throw Error("route");
  const line=coords.map(([longitude,latitude])=>{
    if (!valid({latitude,longitude})) throw Error("geometry");
    return [latitude,longitude];
  });
  const at = ([latitude,longitude])=>({latitude,longitude});
  if (metres(location,at(line[0]))>25 || metres(home,at(line.at(-1)))>25) throw Error("snap");
  const first=steps[0], next=steps[1].maneuver;
  const bearing=first.maneuver?.bearing_after;
  if (first.maneuver?.type!=="depart" || !Number.isFinite(bearing) || bearing<0 || bearing>360 ||
      !Number.isFinite(first.distance) || first.distance<0 || !steps.every(s=>["walking","foot","pedestrian"].includes(s.mode))) throw Error("walking");
  const modifier = next.type === "arrive" ? "approach" : next.modifier;
  if (!["arrive","turn","continue","new name","end of road","fork","notification"].includes(next.type) ||
      !["approach","straight","left","right","slight left","slight right","sharp left","sharp right"].includes(modifier)) throw Error("maneuver");
  return {line, bearing, modifier, stepMetres:Math.round(first.distance), remaining:Math.round(route.distance),
    eta:new Date(Date.now()+route.duration*1000), seconds:Math.round(route.duration)};
}

async function walk(location, home) {
  if (!process.env.VALHALLA_URL) throw Error("not configured");
  const endpoint=new URL("route",process.env.VALHALLA_URL.replace(/\/?$/, "/"));
  const response=await fetch(endpoint,{method:"POST",redirect:"error",signal:AbortSignal.timeout(7000),
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({locations:[location,home].map(p=>({lat:p.latitude,lon:p.longitude,type:"break"})),
      costing:"pedestrian",format:"osrm",shape_format:"geojson",units:"kilometers",directions_type:"instructions"})});
  if(!response.ok) throw Error("routing");
  return parseRoute(await response.json(),location,home);
}
module.exports={walk,valid,metres,deviation,parseRoute};
