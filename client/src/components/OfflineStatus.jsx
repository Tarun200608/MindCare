import {useEffect,useState} from "react";
import {patientScope} from "../offlineStore";
import {syncPatient,refreshNotes} from "../offlinePatient";
import {pick} from "../safety/words";

export default function OfflineStatus({language}) {
  const [online,setOnline] = useState(navigator.onLine);
  const [notice,setNotice] = useState("");
  const scope = patientScope();
  useEffect(()=>{
    if (!scope) return;
    let active = true;
    const reconnect = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) {
        refreshNotes(scope).catch(()=>{if(active) setNotice("media");});
      }
    };
    const status = event => setNotice(event.detail);
    window.addEventListener("patient-sync",status);
    window.addEventListener("offline",reconnect);
    window.addEventListener("online",reconnect);
    window.addEventListener("focus",reconnect);
    const timer = setInterval(()=>syncPatient(scope),30000);
    reconnect();
    return ()=>{
      active=false;
      clearInterval(timer);
      window.removeEventListener("patient-sync",status);
      window.removeEventListener("offline",reconnect);
      window.removeEventListener("online",reconnect);
      window.removeEventListener("focus",reconnect);
    };
  },[scope]);
  if (online && !notice) return null;
  return <div role="status" style={{position:"fixed",bottom:"calc(5.5rem + env(safe-area-inset-bottom))",
    left:"50%",transform:"translateX(-50%)",zIndex:1100,pointerEvents:"none",background:"#15493e",
    color:"white",padding:"6px 14px",borderRadius:18,fontSize:15,width:"max-content",maxWidth:"90vw"}}>
    {!online ? pick(language,"Offline","ఆఫ్‌లైన్","ऑफ़लाइन") :
      notice==="media" ? pick(language,"Some files unavailable offline","కొన్ని ఫైళ్లు ఆఫ్‌లైన్‌లో లేవు","कुछ फ़ाइलें ऑफ़लाइन उपलब्ध नहीं हैं") :
      pick(language,"Waiting to sync","సింక్ కోసం వేచి ఉంది","सिंक बाकी है")}
  </div>;
}
