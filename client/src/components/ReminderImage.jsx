import {useEffect, useState} from "react";
import {API_URL} from "../api";
import {pick} from "../safety/words";

export default function ReminderImage({item, value, onChange, language, disabled}) {
  const [preview,setPreview] = useState(null);
  const [error,setError] = useState(false);
  const source = value === undefined && item?.hasImage
    ? API_URL + "/api/reminders/" + item._id + "/image?v=" + encodeURIComponent(item.updatedAt || "")
    : value;
  const l = (...words) => pick(language,...words);
  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    let url;
    async function load() {
      let blob = source;
      if (typeof source === "string") {
        const response = await fetch(source,{
          signal:controller.signal,
          headers:{Authorization:"Bearer "+localStorage.getItem("mindset_ner_token")}
        });
        if (!response.ok) throw Error();
        blob = await response.blob();
      }
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setPreview({source,url});
    }
    load().catch(() => {
      if (!controller.signal.aborted) setPreview({source,failed:true});
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  },[source]);

  if (!source && !onChange) return null;
  const current = source && preview?.source === source ? preview : null;
  return <div style={{minWidth:0,gridColumn:"1 / -1",marginBlock:8}}>
    {onChange && <label style={{display:"grid",gap:6}}>
      {l("Image (optional)","చిత్రం (ఐచ్ఛికం)","चित्र (वैकल्पिक)")} · JPEG, PNG, WebP · 5 MB
      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled}
        style={{maxWidth:"100%",minWidth:0}} onChange={event=>{
          const file = event.target.files[0];
          event.target.value = "";
          if (!file) return;
          const invalid = file.size > 5*1024*1024 || !["image/jpeg","image/png","image/webp"].includes(file.type);
          setError(invalid);
          if (!invalid) onChange(file);
        }}/>
    </label>}
    {error && <p role="alert">{l("Choose a supported image up to 5 MB.","5 MB లోపు సరైన చిత్రం ఎంచుకోండి.","5 MB तक का मान्य चित्र चुनें।")}</p>}
    {current?.url && <img src={current.url} alt={item?.title || l("Reminder image","రిమైండర్ చిత్రం","रिमाइंडर चित्र")}
      onError={()=>setPreview({source,failed:true})}
      style={{display:"block",width:"100%",height:"auto",maxHeight:"min(22vh,180px)",objectFit:"contain",marginBlock:8}}/>}
    {current?.failed && <small>{l("Image unavailable","చిత్రం అందుబాటులో లేదు","चित्र उपलब्ध नहीं है")}</small>}
    {source && onChange && <button type="button" disabled={disabled} onClick={()=>{setError(false);onChange(null);}}>
      {l("Remove image","చిత్రం తొలగించండి","चित्र हटाएं")}
    </button>}
  </div>;
}
