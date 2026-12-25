import { useEffect, useState } from "react";
import { patientPhoto } from "../usePatientProfile";

export default function PatientAvatar({ patientId, name, photoUpdatedAt, className }) {
  const [photo, setPhoto] = useState(null);
  const token = localStorage.getItem("mindset_ner_token");
  const photoKey = `${patientId}:${photoUpdatedAt}`;

  useEffect(() => {
    if (!patientId || !photoUpdatedAt || !token) return;
    const controller = new AbortController();
    let url;
    const load = async () => {
      try {
        const blob = await patientPhoto(patientId,photoUpdatedAt,token);
        if (!blob || controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setPhoto({ key: photoKey, url });
      } catch { /* Keep the initial if the photo cannot be loaded. */ }
    };
    load();
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [patientId, photoUpdatedAt, token, photoKey]);

  return <span className={`patient-photo-avatar ${className || ""}`} aria-hidden="true">
    {photo?.key === photoKey ? <img src={photo.url} alt="" onError={() => setPhoto(null)} /> : name?.slice(0, 1).toUpperCase() || "P"}
  </span>;
}
