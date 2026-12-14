import { Capacitor, registerPlugin } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { API_URL } from "./api";
import socket from "./socket";

export const android = Capacitor.getPlatform() === "android" && Capacitor.isPluginAvailable("MindPush");
export const nativePush = registerPlugin("MindPush");
const url = API_URL + "/api/push-devices";
const auth = () => "Bearer " + localStorage.getItem("mindset_ner_token");
let current;
export function postAlert(event) {
  if (current && event.id) nativePush.post({...event,owner:current.owner}).catch(console.warn);
}
export function logoutPush() {
  if (!android) return;
  current = null;
  nativePush.logout().catch(console.warn);
  const id = localStorage.getItem("pushInstallation");
  if (id) fetch(url+"/"+id,{method:"DELETE",headers:{Authorization:auth()}}).catch(()=>{});
}
export function watchPush(owner,role,action) {
  if (!android || !owner) return;
  const session = current = {owner,role};
  let retry;
  async function register() {
    if (current !== session || document.hidden) return;
    clearTimeout(retry);
    try {
      const device = await nativePush.configure(session);
      if (current !== session) return;
      if (device.token) {
        localStorage.setItem("pushInstallation",device.installation);
        const res = await fetch(url,{method:"PUT",headers:{Authorization:auth(),"Content-Type":"application/json"},body:JSON.stringify(device)});
        if (!res.ok) throw Error("Device registration failed");
        if (!(await res.json()).enabled) console.warn("Render Firebase credentials unavailable");
      } else throw Error("Firebase token unavailable");
    } catch {
      if (current===session) retry=setTimeout(register,60000);
    }
  }
  const handlers = {
    "connect":register,
    "elder-message:new":m=>role==="patient" && postAlert({kind:"message",id:m.messageId,contact:m.fromPatientId}),
    "wandering:alertCreated":({alert})=>postAlert({kind:"wander",id:alert?._id}),
    "wandering:alertUpdated":({alert})=>alert?.status==="resolved" && postAlert({kind:"resolved",id:alert._id})
  };
  for(const [event,fn] of Object.entries(handlers)) socket.on(event,fn);
  document.addEventListener("visibilitychange",register);
  const listeners = [nativePush.addListener("refresh",register),nativePush.addListener("action",event=>{
    if(current===session && event.owner===owner) action(event);
  })];
  register();
  LocalNotifications.requestPermissions().then(()=>role==="patient" && nativePush.access?.()).catch(console.warn);
  return ()=>{
    if(current===session) current=null;
    clearTimeout(retry);
    for(const [event,fn] of Object.entries(handlers)) socket.off(event,fn);
    document.removeEventListener("visibilitychange",register);
    listeners.forEach(l=>l.then(h=>h.remove()));
  };
}
