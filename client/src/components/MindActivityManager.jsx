import RecallManager from "../recall/Manager";
import { WorkspaceIcon as Icon } from "./WorkspaceShell";
import { mindTypes, outcome } from "../utils/mindSessions";
import "./ActivityAdmin.css";
import FamiliarPeopleManager from "./FamiliarPeopleManager";
import { useEffect, useRef, useState } from "react";
import { getUIText } from "../uiTranslations";
import { Picture, ResourceState } from "./MindActivityUI";
import { MemoryNarration, MusicPlayer, itemPath } from "./MindMediaActivities";
import { activities, localized, mindText } from "./mindActivityContent";
import { mindFetch, patientPath, updateMindSettings, useMindAudio, useMindResource } from "./mindActivityServices";

const icons = { basket:"grid", kitchen:"grid",objects:"layers", all:"grid", familyFamiliarity:"people", music:"notes", memoryLane:"landscape" };
const duration = seconds => Number.isFinite(seconds) ? Math.floor(seconds/60) + "m " + seconds%60 + "s" : "—";

function Heading({ icon, title, help }) {
  return <header className="admin-heading">
    <span className="plan-icon"><Icon name={icon} size={30}/></span>
    <div><h2>{title}</h2>{help && <p>{help}</p>}</div>
  </header>;
}

export default function MindActivityManager({ patientId, patientName, sessions, language }) {
  const resource = useMindResource(patientPath(patientId, "settings"));
  const [settings, setSettings] = useState(null);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [kind, setKind] = useState("all");
  const [expanded, setExpanded] = useState(false);
  const t = key => getUIText(language, key, {name:patientName});
  const title = key => key === "all" ? t("adminAll") : localized(activities[key], language);
  const rows = kind === "all" ? sessions : sessions.filter(row => row.gameType === kind);
  const timed = rows.filter(row => Number.isFinite(row.durationSeconds));
  const stats = [
    ["layers", rows.length, "totalSessions"],
    ["check", rows.length ? Math.round(100 * rows.filter(row => !outcome(row)).length / rows.length) + "%" : "—", "completionRate"],
    ["clock", timed.length ? duration(Math.round(timed.reduce((sum,row) => sum + row.durationSeconds,0) / timed.length)) : "—", "averageDuration"],
  ];
  const current = settings || resource.data?.settings;
  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const response = await updateMindSettings(patientId, current);
      setSettings((await response.json()).settings);
      setNotice(t("savedSuccessfully"));
    } catch (error) { setNotice(error.message); }
    finally { setSaving(false); }
  };
  return <section className="activity-admin">
    <nav aria-label={t("historyGames")}>
      {["all", ...mindTypes].map(type => <button key={type} aria-pressed={kind === type}
        onClick={() => { setKind(type); setExpanded(false); }}>
        <Icon name={type === "familyFamiliarity" ? "person" : icons[type]} size={26}/>{title(type)}
        {type === "familyFamiliarity" && current?.recognitionEnabled && <i aria-hidden="true"/>}
      </button>)}
    </nav>
    {!current ? <ResourceState resource={resource} language={language}/> :
      <form className="admin-panel admin-settings" onSubmit={save}>
        <Heading icon="settings" title={t("activitySettings")} help={t("adminCustomize")}/>
        <label><Icon name="bars" size={25}/><span>{t("adminDifficulty")}
          <select value={current.difficulty} disabled={saving} onChange={event => {setNotice(""); setSettings({...current, difficulty:Number(event.target.value)});}}>
            {[1,2,3].map(level => <option key={level} value={level}>{mindText("easy"+(level-1), language)}</option>)}
          </select></span>
        </label>
        <label><Icon name="people"/>{title("findLovedOne")}
          <input type="checkbox" role="switch" checked={current.recognitionEnabled} disabled={saving}
            onChange={event => {setNotice(""); setSettings({...current, recognitionEnabled:event.target.checked});}}/>
        </label>
        <div><button disabled={saving}><Icon name="check"/>{saving ? t("saving") : t("saveChanges")}</button></div>
        {notice && <p role="status">{notice}</p>}
      </form>}
    <section className="admin-panel admin-overview">
      <Heading icon="bars" title={t("activityOverview")} help={t("adminOverviewHelp")}/>
      <div className="admin-stats">{stats.map(([icon,value,label]) =>
        <article key={label}><span className="plan-icon"><Icon name={icon} size={23}/></span>
          <strong>{value}</strong>{t(label)}</article>)}</div>
    </section>
    <div className="admin-bottom">
      {["kitchen","objects","basket"].includes(kind)?<RecallManager key={patientId+kind} patientId={patientId} kind={kind} language={language} difficulty={current?.difficulty}/>:
        kind === "all" || kind === "familyFamiliarity" ?
        <FamiliarPeopleManager patientId={patientId} language={language}/> :
        <section className="admin-panel mind-manager">
          <Heading icon={icons[kind]} title={title(kind)}/>
          <ContentManager key={kind} kind={kind === "music" ? "music" : "memory"} patientId={patientId} language={language}/>
        </section>}
      <section className="admin-panel admin-recent">
        <Heading icon="clock" title={t("perfRecent")} help={t("adminRecent")}/>
        {!rows.length ? <p>{t("noActivity")}</p> : <>
          <table>
            <thead><tr><th>{t("activity")}</th><th>{t("perfDate")}</th><th>{t("perfDuration")}</th></tr></thead>
            <tbody>{(expanded ? rows : rows.slice(0,6)).map(row => <tr key={row.id}>
              <td><Icon name={icons[row.gameType]} size={20}/>{title(row.gameType)}</td>
              <td><Icon name="calendar" size={16}/>{new Date(row.createdAt).toLocaleString(language,{month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"})}</td>
              <td><Icon name="clock" size={16}/>{duration(row.durationSeconds)}</td>
            </tr>)}</tbody>
          </table>
          {rows.length > 6 && <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {t(expanded ? "showLess" : "viewAllSessions")} {expanded ? "↑" : "→"}
          </button>}
        </>}
      </section>
    </div>
  </section>;
}

function ContentManager({ kind, patientId, language }) {
  const collection = patientPath(patientId, "content");
  const resource = useMindResource(`${collection}?kind=${kind}`);
  const [edit, setEdit] = useState(undefined);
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
  const beginEdit = (item) => { audio.stop(); setPreview(null); setEdit(item); setRecorded(null); setNotice(""); };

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
      setEdit(undefined);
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
    try { await mindFetch(itemPath(patientId, item._id), { method: "DELETE" }); resource.reload(); }
    catch (error) { setNotice(error.message); }
  };
  return <>
    {notice && <p role="status">{notice}</p>}
    {edit === undefined ? <button className="workspace-primary" type="button" onClick={() => beginEdit(null)}>{kind === "music" ? "Add song" : "Add memory"}</button>
      : <form className="mind-manager-form" onSubmit={save} key={edit?._id || "new"}>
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
          <button className="workspace-primary" type="submit" disabled={busy || recording}>{t("saveChanges")}</button>
          <button className="workspace-outline" type="button" disabled={busy || recording} onClick={() => beginEdit(undefined)}>{t("cancel")}</button>
        </div>
      </form>}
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
    {preview && <div className="mind-passive" key={preview._id}>
      {preview.hasPhoto && <Picture photoPath={itemPath(patientId, preview._id, "photo")} language={language} />}
      <h3>{preview.title}</h3>
      {preview.description && <p>{preview.description}</p>}
      {kind === "music" ? <MusicPlayer item={preview} patientId={patientId} language={language} audio={audio} />
        : <MemoryNarration item={preview} patientId={patientId} language={language} audio={audio} />}
    </div>}
  </>;
}
