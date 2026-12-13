function valid(point){
  return Number.isFinite(point?.latitude)&&Math.abs(point.latitude)<=90 &&
    Number.isFinite(point.longitude)&&Math.abs(point.longitude)<=180 &&
    (point.latitude!==0||point.longitude!==0);
}
export function checkFix(fix,now=Date.now()){
  if(!valid(fix?.coords)||!Number.isFinite(fix.timestamp)||now-fix.timestamp>30000||fix.timestamp>now+1000)return "locationHelp";
  if(!Number.isFinite(fix.coords.accuracy)||fix.coords.accuracy<=0||fix.coords.accuracy>25)return "poor";
}
export function homeRoute(home){
  if(!valid(home))return {error:"noHome"};
  if(home.independent!==true)return {error:"needCompanion"};
  return {url:"https://www.google.com/maps/dir/?api=1&destination="+home.latitude+","+home.longitude};
}
export function atHome(fix,home,now=Date.now()){
  if(checkFix(fix,now)||!valid(home)||fix.coords.accuracy>15)return false;
  const rad=Math.PI/180, p=fix.coords;
  const a=Math.sin((p.latitude-home.latitude)*rad/2)**2+
    Math.cos(p.latitude*rad)*Math.cos(home.latitude*rad)*Math.sin((p.longitude-home.longitude)*rad/2)**2;
  const metres=12742000*Math.asin(Math.sqrt(a));
  return metres+p.accuracy<=20;
}
