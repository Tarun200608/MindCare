import {useEffect} from "react";
import {MapContainer,TileLayer,Polyline,Circle,CircleMarker,Tooltip,useMap,useMapEvents} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {getUIText} from "../uiTranslations";
import {words} from "./words";

export const located=p=>Number.isFinite(p?.latitude)&&Number.isFinite(p.longitude);
const pair=p=>[p.latitude,p.longitude];
function Fit({bounds,onPin}){
  const map=useMap();
  useMapEvents({click:e=>onPin?.({latitude:e.latlng.lat,longitude:e.latlng.lng})});
  useEffect(()=>{
    if(bounds)map.fitBounds(JSON.parse(bounds),{padding:[45,45],maxZoom:17,animate:false});
  },[bounds,map]);
  return null;
}
export default function JourneyMap({location,home,zone,route,onPin,language,fresh}){
  const points=[location,home,zone].filter(located).map(pair);
  const bounds=points.concat(route?.line||[]);
  const t=k=>getUIText(language,k);
  const w=words(language);
  return <MapContainer className="journey-map" center={points[0]||[20,78]} zoom={points.length?15:4}
    scrollWheelZoom={false} key={onPin?"pin":"journey"}>
    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'/>
    <Fit bounds={!onPin && bounds.length?JSON.stringify(bounds):null} onPin={onPin}/>
    {located(zone)&&<Circle center={pair(zone)} radius={zone.radiusMeters} pathOptions={{color:"#347940",fillOpacity:.09,dashArray:"6 4"}}/>}
    {route?.line && <Polyline positions={route.line} pathOptions={{color:"#075fbd",weight:7}}/>}
    {located(home)&&<CircleMarker center={pair(home)} radius={12} pathOptions={{color:"white",fillColor:"#006148",fillOpacity:1}}>
      <Tooltip permanent direction="top">{home.name||"⌂"}</Tooltip>
    </CircleMarker>}
    {located(location)&&<CircleMarker center={pair(location)} radius={10} pathOptions={{color:"white",fillColor:"#ac3434",fillOpacity:1}}>
      <Tooltip permanent direction="bottom">{fresh?w("current"):t("lastKnown")}</Tooltip>
    </CircleMarker>}
  </MapContainer>;
}
