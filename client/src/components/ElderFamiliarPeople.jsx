import { useEffect, useState } from "react";
import { API_URL } from "../api";
import { getUIText } from "../uiTranslations";
import { WorkspaceIcon } from "./WorkspaceShell";

export default function ElderFamiliarPeople({ patientId, language, onView }) {
  const [people, setPeople] = useState(null);
  const [failed, setFailed] = useState(false);
  const t = (key) => getUIText(language, key);

  useEffect(() => {
    if (!patientId) return;
    const controller = new AbortController();
    const urls = [];
    const options = {
      headers: { Authorization: `Bearer ${localStorage.getItem("mindset_ner_token")}` },
      signal: controller.signal,
    };
    const load = async () => {
      try {
        const response = await fetch(`${API_URL}/api/familiar-people/${patientId}`, options);
        if (!response.ok) throw new Error();
        const data = await response.json();
        const cards = await Promise.all((data.people || []).slice(0, 4).map(async (person) => {
          try {
            const photo = await fetch(`${API_URL}/api/familiar-people/photo/${person._id}`, options);
            if (!photo.ok || !photo.headers.get("content-type")?.startsWith("image/")) return person;
            const blob = await photo.blob();
            if (controller.signal.aborted) return person;
            const url = URL.createObjectURL(blob);
            urls.push(url);
            return { ...person, url };
          } catch {
            return person;
          }
        }));
        if (!controller.signal.aborted) setPeople(cards);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    };
    load();
    return () => {
      controller.abort();
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [patientId]);

  return (
    <section className="elder-familiar-panel">
      <div className="elder-panel-heading">
        <h2><WorkspaceIcon name="heart" />{t("elderFamiliarPeople")}</h2>
        {people?.length > 0 && <button className="elder-text-button" type="button" onClick={onView}>{t("elderViewAll")} <span aria-hidden="true">→</span></button>}
      </div>
      {people?.length > 0 ? <div className="elder-familiar-grid">{people.map((person) => (
        <div className="elder-familiar-card" key={person._id}>
          {person.url ? <img src={person.url} alt="" /> : <span className="elder-avatar" aria-hidden="true">{person.name.slice(0, 1).toUpperCase()}</span>}
          <strong>{person.name}</strong>
        </div>
      ))}</div> : <p className="elder-panel-empty">{t(failed ? "couldNotPrepareFamiliaritySession" : people ? "noFamiliarPeopleAdded" : "loading")}</p>}
    </section>
  );
}
