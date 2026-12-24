import ReminderVoice from "./ReminderVoice";
import { WorkspaceIcon as Icon } from "./WorkspaceShell";
import { useEffect, useState } from "react";
import { API_URL } from "../api";
import { getUIText } from "../uiTranslations";

function FamiliarPeopleManager({ patientId, language = "en-IN" }) {
  const t = (key) => getUIText(language, key);
  const formatText = (key, values) => Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, value),
    t(key),
  );
  const [people, setPeople] = useState([]);
  const [name, setName] = useState("");
  const [audio, setAudio] = useState(null);
  const [editAudio, setEditAudio] = useState(null);
  const [recording, setRecording] = useState("");
  const english = language === "en-IN";
  const [photo, setPhoto] = useState(null);
  const [photoUrl, setPhotoUrl] = useState("");
  useEffect(() => {
    const url = photo ? URL.createObjectURL(photo) : "";
    setPhotoUrl(url);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [photo]);
  const audioPicker = (editing) => {
    const slot = editing ? "edit" : "add";
    const active = recording === slot;
    const value = editing ? editAudio : audio;
    return <details className="loved-audio" open={!editing}>
      <summary onClick={event => { if (active) event.preventDefault(); }}>
        <Icon name="microphone" size={20}/> {english ? "Voice recording (optional)" : t("familiarNameAudio")} {value && "✓"}
      </summary>
      <ReminderVoice language={language} nameClip value={value}
        onChange={editing ? setEditAudio : setAudio}
        onBusy={busy => setRecording(busy ? slot : "")}
        disabled={saving || (!!recording && !active)} />
    </details>;
  };
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [showAllPeople, setShowAllPeople] = useState(false);
  const [photoPreviews, setPhotoPreviews] = useState({});
  const [editingId, setEditingId] = useState("");
  const [editName, setEditName] = useState("");
  const [editPhoto, setEditPhoto] = useState(null);
  const token = localStorage.getItem("mindset_ner_token");

  const loadPeople = async () => {
    const response = await fetch(`${API_URL}/api/familiar-people/${patientId}`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || t("couldNotLoadFamiliarPeople"));
    setPeople(data.people || []);
  };

  useEffect(() => { loadPeople().catch((error) => setMessage(error.message)); }, [patientId]);

  useEffect(() => {
    let cancelled = false;
    const objectUrls = [];
    const loadPreviews = async () => {
      const previews = {};
      await Promise.all((showAllPeople ? people : people.slice(0, 5)).map(async (person) => {
        try {
          const response = await fetch(`${API_URL}/api/familiar-people/photo/${person._id}`, { headers: { Authorization: `Bearer ${token}` }, cache: "force-cache" });
          if (!response.ok) return;
          const url = URL.createObjectURL(await response.blob());
          objectUrls.push(url);
          previews[person._id] = url;
        } catch { /* Keep the name row usable if an old photo is unavailable. */ }
      }));
      if (!cancelled) setPhotoPreviews(previews);
    };
    loadPreviews();
    return () => { cancelled = true; objectUrls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [people, showAllPeople, token]);

  const addPerson = async (event) => {
    event.preventDefault();
    if (recording || !name.trim() || !photo) return;
    setSaving(true); setMessage("");
    try {
      const formData = new FormData();
      formData.append("patientId", patientId); formData.append("name", name.trim()); formData.append("photo", photo);
      formData.append("relationship", new FormData(event.currentTarget).get("relationship") || "");
      const nameAudio = audio;
      if (nameAudio?.size) formData.append("nameAudio", nameAudio);
      const response = await fetch(`${API_URL}/api/familiar-people`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("couldNotAddFamiliarPerson"));
      setName(""); setPhoto(null); setAudio(null); event.target.reset(); await loadPeople();
      setMessage(t("familiarPersonAdded"));
    } catch (error) { setMessage(error.message); } finally { setSaving(false); }
  };

  const beginEdit = (person) => {
    setEditAudio(null); setEditingId(person._id); setEditName(person.name); setEditPhoto(null); setMessage("");
  };

  const saveEdit = async (event, personId) => {
    event.preventDefault();
    if (recording || (!editName.trim() && !editPhoto)) return;
    setSaving(true); setMessage("");
    try {
      const formData = new FormData();
      if (editName.trim()) formData.append("name", editName.trim());
      formData.append("relationship", new FormData(event.currentTarget).get("relationship") || "");
      const nameFields = new FormData(event.currentTarget);
      const nameAudio = editAudio;
      if (nameAudio?.size) formData.append("nameAudio", nameAudio);
      if (nameFields.has("removeNameAudio")) formData.append("removeNameAudio", "true");
      if (editPhoto) formData.append("photo", editPhoto);
      const response = await fetch(`${API_URL}/api/familiar-people/${personId}`, { method: "PUT", headers: { Authorization: `Bearer ${token}` }, body: formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("couldNotUpdateFamiliarPerson"));
      setEditAudio(null); setEditingId(""); setEditName(""); setEditPhoto(null); await loadPeople();
      setMessage(t("familiarPersonUpdated"));
    } catch (error) { setMessage(error.message); } finally { setSaving(false); }
  };

  const removePerson = async (personId) => {
    if (!window.confirm(t("confirmRemoveFamiliarPerson"))) return;
    try {
      const response = await fetch(`${API_URL}/api/familiar-people/${personId}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("couldNotRemoveFamiliarPerson"));
      await loadPeople();
    } catch (error) { setMessage(error.message); }
  };

  const visiblePeople = showAllPeople ? people : people.slice(0, 5);
  return <div className="manage-columns">
    <section className="manage-box"><h3>{english ? "Add a person" : t("addPerson")}</h3>
  <form className="familiar-person-form" onSubmit={addPerson}>
    <label><Icon name="person" size={19}/><input value={name} onChange={(event) => setName(event.target.value)} maxLength="100" placeholder={t("personName")} aria-label={t("personName")} required /></label>
    <label><Icon name="people" size={19}/><input name="relationship" maxLength="80" aria-label={t("familyRelationship")} placeholder={t("familyRelationship")} /></label>
    <label className="photo-slot">
      {photoUrl ? <img src={photoUrl} alt={photo?.name || ""}/> : <><Icon name="camera" size={38}/>{english ? "Upload photo" : t("personPhoto")}</>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setPhoto(event.target.files?.[0] || null)} title={t("familiarPeopleImageHelp")} aria-label={t("personPhoto")} required /></label>
    {audioPicker(false)}
    <button type="submit" disabled={saving || !!recording}><Icon name="plus"/>{saving ? t("adding") : t("addPerson")}</button></form>{message && <p className="familiar-people-message" role="status">{message}</p>}</section><section className="manage-box"><h3>{t("savedPeople")} ({people.length})</h3>
    <div className="familiar-people-list">{visiblePeople.map((person) => editingId === person._id ? <form className="familiar-person-edit" key={person._id} onSubmit={(event) => saveEdit(event, person._id)}><img className="familiar-person-thumbnail" src={photoPreviews[person._id]} alt={formatText("photoOfPerson", { name: person.name })} />
<input value={editName} onChange={(event) => setEditName(event.target.value)} maxLength="100" aria-label={formatText("nameForPerson", { name: person.name })} /><input name="relationship" maxLength="80" aria-label={t("familyRelationship")} placeholder={t("familyRelationship")} defaultValue={person.relationship} /><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setEditPhoto(event.target.files?.[0] || null)} aria-label={formatText("replacementPhotoForPerson", { name: person.name })} />{audioPicker(true)}{!editAudio && person.nameAudio?.mimeType && <label><input type="checkbox" name="removeNameAudio" />{t("removeNameAudio")}</label>}<button type="submit" disabled={saving || !!recording}>{t("save")}</button><button type="button" disabled={!!recording} onClick={() => {setEditAudio(null); setEditingId("");}}>{t("cancel")}</button></form> : <div key={person._id} className="familiar-person-row">{photoPreviews[person._id] ? <img className="familiar-person-thumbnail" src={photoPreviews[person._id]} alt={formatText("photoOfPerson", { name: person.name })} /> : <span className="familiar-person-placeholder" aria-hidden="true">{person.name?.[0]}</span>}<strong>{person.name}{person.relationship && <small>{person.relationship}</small>}</strong><button type="button" className="edit-familiar-person" disabled={!!recording} onClick={() => beginEdit(person)}><Icon name="pencil" size={18}/>{t("edit")}</button><button type="button" disabled={!!recording} onClick={() => removePerson(person._id)}><Icon name="trash" size={18}/>{t("remove")}</button></div>)}{people.length === 0 && <p className="caregiver-empty-state compact">{t("noFamiliarPeopleAdded")}</p>}</div>{people.length > 5 && <button type="button" disabled={!!recording} className="show-all-familiar-people" onClick={() => setShowAllPeople((showing) => !showing)} aria-expanded={showAllPeople}>{showAllPeople ? t("showLess") : formatText("showAllPeople", { count: people.length })}</button>}</section></div>;
}

export default FamiliarPeopleManager;
