import RoutineEditor from "./RoutineEditor";
import { pick } from "../safety/words";
import { makeRoutine, periods, steps } from "./dailyRoutineContent";
import RecallManager from "../recall/Manager";
import { WorkspaceIcon as Icon } from "./WorkspaceShell";
import { mindTypes } from "../utils/mindSessions";
import "./ActivityAdmin.css";
import FamiliarPeopleManager from "./FamiliarPeopleManager";
import { useEffect, useRef, useState } from "react";
import { getUIText } from "../uiTranslations";
import { Picture, ResourceState } from "./MindActivityUI";
import { MemoryNarration, MusicPlayer, itemPath } from "./MindMediaActivities";
import { activities, localized } from "./mindActivityContent";
import { mindFetch, patientPath, useMindAudio, useMindResource } from "./mindActivityServices";

const icons = { routineRecall:"calendar", kitchen:"grid",objects:"layers", familyFamiliarity:"people", music:"notes", memoryLane:"landscape" };

function Heading({ icon, title, help }) {
  return <header className="admin-heading">
    <span className="plan-icon"><Icon name={icon} size={30}/></span>
    <div><h2>{title}</h2>{help && <p>{help}</p>}</div>
  </header>;
}

export default function MindActivityManager({ patientId, language, self = false }) {
  const resource = useMindResource(patientPath(patientId, "settings"));
  const [kind, setKind] = useState(mindTypes[0]);
  const t = key => getUIText(language, key);
  const title = key => localized(activities[key], language);
  const current = resource.data?.settings;
  const help = {
    familyFamiliarity: language === "en-IN" ? "Manage familiar people for recognition activities." : t("peopleHelp"),
    music: pick(language,"Manage songs and favourite music.","పాటలను నిర్వహించండి.","गीत प्रबंधित करें।"),
    memoryLane: pick(language,"Manage photographs and family stories.","ఫోటోలు, కథలను నిర్వహించండి.","तस्वीरें और कहानियाँ प्रबंधित करें।"),
    kitchen: pick(language,"Manage recipes and their preparation steps.","వంటకాలు, దశలను నిర్వహించండి.","व्यंजन और उनके चरण प्रबंधित करें।"),
    objects: pick(language,"Manage familiar objects and their uses.","వస్తువులు, వాటి ఉపయోగాలను నిర్వహించండి.","वस्तुएँ और उनके उपयोग प्रबंधित करें।"),
    routineRecall: self ? pick(language,"Edit my daily steps and activity settings.","నా రోజువారీ దశలను మార్చండి.","अपने दैनिक चरण बदलें।") : pick(language,"Review daily steps based on reminders and activity settings.","రోజువారీ దశలను చూడండి.","दैनिक चरण देखें।")
  };
  return <section className="activity-admin">
    <nav aria-label={t("historyGames")}>
      {mindTypes.map(type => <button key={type} aria-pressed={kind === type}
        onClick={() => setKind(type)}>
        <Icon name={type === "familyFamiliarity" ? "person" : icons[type]} size={26}/>{title(type)}
      </button>)}
    </nav>
    <Heading icon={icons[kind]} title={title(kind)} help={help[kind]}/>
    <div className="admin-bottom">
      {kind === "routineRecall" ?
        self ? <RoutineEditor patientId={patientId} language={language} settings={resource}/> :
        <RoutineOverview patientId={patientId} language={language} settings={resource}/> :
        ["kitchen","objects"].includes(kind)?<RecallManager self={self} key={patientId+kind} patientId={patientId} kind={kind} language={language} difficulty={current?.difficulty}/>:
        kind === "familyFamiliarity" ?
        <FamiliarPeopleManager patientId={patientId} language={language}/> :
        <section className="manage-columns">
          <ContentManager key={kind} kind={kind === "music" ? "music" : "memory"} patientId={patientId} language={language}/>
        </section>}
    </div>
  </section>;
}

function ContentManager({ kind, patientId, language }) {
  const collection = patientPath(patientId, "content");
  const resource = useMindResource(`${collection}?kind=${kind}`);
  const [edit, setEdit] = useState(null);
  const [preview, setPreview] = useState(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState(null);
  const capture = useRef(null);
  const mounted = useRef(false);
  const audio = useMindAudio(language);
  const t = (key) => getUIText(language, key);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const session = capture.current;
      capture.current = null;
      session?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);
  const editor = useRef(null);
  const beginEdit = (item) => {
    audio.stop();
    setPreview(null);
    setEdit(item);
    setRecorded(null);
    setNotice("");
    if (item) editor.current?.scrollIntoView({block:"nearest"});
  };

  const record = async () => {
    if (capture.current) {
      const { recorder } = capture.current;
      if (recorder.state === "recording") recorder.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setNotice("Microphone recording is unavailable. You can upload an audio file.");
      return;
    }
    setBusy(true);
    setNotice("");
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      const active = { recorder, stream };
      capture.current = active;
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        if (capture.current !== active) return;
        capture.current = null;
        setRecording(false);
        const mime = (recorder.mimeType || "audio/webm").split(";")[0];
        setRecorded(new File(chunks, mime === "audio/mp4" ? "memory.m4a" : mime === "audio/ogg" ? "memory.ogg" : "memory.webm", { type: mime }));
      };
      recorder.start();
      setRecorded(null);
      setRecording(true);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      setNotice("Could not start recording. Check microphone permission or upload an audio file.");
    } finally { if (mounted.current) setBusy(false); }
  };
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const body = new FormData(event.currentTarget);
    body.set("kind", kind);
    body.set("favorite", String(body.has("favorite")));
    for (const field of ["photo", "audio"]) if (!body.get(field)?.size) body.delete(field);
    if (recorded) body.set("audio", recorded);
    try {
      await mindFetch(edit ? itemPath(patientId, edit._id) : collection, { method: edit ? "PUT" : "POST", body });
      event.target.reset();
      setEdit(null);
      setRecorded(null);
      resource.reload();
      setNotice(t("savedSuccessfully"));
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  };
  const remove = async (item) => {
    if (!window.confirm(t("confirmRemove"))) return;
    audio.stop();
    setPreview(null);
    try { await mindFetch(itemPath(patientId, item._id) + "?manage=1", { method: "DELETE" }); resource.reload(); }
    catch (error) { setNotice(error.message); }
  };
  const music = kind === "music";
  const add = music ? pick(language,"Add song","పాట జోడించండి","गीत जोड़ें") : pick(language,"Add memory","జ్ఞాపకం జోడించండి","याद जोड़ें");
  return <>
    <section ref={editor} className="manage-box"><h3>{edit ? t("edit") : add}</h3>
    {notice && <p role="status">{notice}</p>}
    <form className="mind-manager-form" onSubmit={save} key={edit?._id || "new"}>
        <label>{kind === "music" ? "Song title" : "Memory title"}<input name="title" defaultValue={edit?.title} maxLength={120} required={kind === "music"} /></label>
        {kind === "memory" && <>
          <label>Description<textarea name="description" defaultValue={edit?.description} maxLength={600} /></label>
          <label>Date or year<input name="dateLabel" defaultValue={edit?.dateLabel} maxLength={60} /></label>
        </>}
        <label>{kind === "music" ? "Cover photo (optional)" : "Photograph"}<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required={kind === "memory" && !edit?.hasPhoto} /></label>
        <label>{kind === "music" ? "Authorized audio file" : "Family voice recording (optional)"}<input name="audio" type="file" accept="audio/*,.m4a,.mp3,.wav,.webm,.ogg" required={kind === "music" && !edit?.hasAudio} /></label>
        {kind === "music" ? <><p>Upload music you have permission to share. Audio can be up to 8 MB and photos up to 4 MB.</p><label><input type="checkbox" name="favorite" defaultChecked={edit?.favorite} /> Favourite song</label></>
          : <div className="mind-actions"><button className="workspace-outline" type="button" onClick={record} disabled={busy}>{recording ? "Stop recording" : "Record voice"}</button><span role="status">{recorded ? "Recording ready" : ""}</span></div>}
        <div className="mind-actions">
          <button className="workspace-primary" type="submit" disabled={busy || recording}>{edit ? t("saveChanges") : add}</button>
          {edit && <button className="workspace-outline" type="button" disabled={busy || recording} onClick={() => beginEdit(null)}>{t("cancel")}</button>}
        </div>
      </form>
    </section>
    <section className="manage-box">
    <h3>{music ? pick(language,"Saved songs","పాటలు","गीत") : pick(language,"Saved memories","జ్ఞాపకాలు","यादें")} ({resource.data?.items?.length ?? 0})</h3>
    {!resource.data ? <ResourceState resource={resource} language={language} />
      : <ul className="mind-managed-list">
        {resource.data.items.map((item) => <li key={item._id}>
          <strong>{item.title || "Untitled memory"}{item.favorite ? " ★" : ""}{item.hidden ? " · Hidden by patient" : ""}</strong>
          <div className="mind-actions">
            <button className="workspace-outline" type="button" onClick={() => { audio.stop(); setPreview(preview?._id === item._id ? null : item); }}>{preview?._id === item._id ? t("close") : "Preview"}</button>
            {!item.hidden && <button className="workspace-outline" type="button" disabled={recording || busy} onClick={() => beginEdit(item)}>{t("edit")}</button>}
            <button className="workspace-outline" type="button" disabled={recording || busy} onClick={() => remove(item)}>{t("remove")}</button>
          </div>
        </li>)}
      </ul>}
    </section>
    {preview && <div className="mind-passive" key={preview._id}>
      {preview.hasPhoto && <Picture photoPath={itemPath(patientId, preview._id, "photo")} language={language} />}
      <h3>{preview.title}</h3>
      {preview.description && <p>{preview.description}</p>}
      {kind === "music" ? <MusicPlayer item={preview} patientId={patientId} language={language} audio={audio} />
        : <MemoryNarration item={preview} patientId={patientId} language={language} audio={audio} />}
    </div>}
  </>;
}

function RoutineOverview({patientId, language, settings}) {
  const reminders = useMindResource("/api/reminders/" + patientId);
  const pending = !settings.data ? settings : !reminders.data ? reminders : null;
  if (pending) return <ResourceState resource={pending} language={language}/>;
  const level = settings.data.settings?.difficulty || 1;
  return <section className="admin-panel">
    <div className="admin-routines">
      {periods.map((period, index) => (
        <article className="manage-box" key={index}>
          <h3>{localized(period, language)}</h3>
          <ol>{makeRoutine(index, level, reminders.data.reminders, settings.data.settings?.routineSteps).sequence.map(id =>
            <li key={id}>{localized(steps[id], language)}</li>
          )}</ol>
        </article>
      ))}
    </div>
  </section>;
}
