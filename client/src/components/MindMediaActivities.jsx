import {missingText} from "../activityOffline";
import { useEffect, useRef, useState } from "react";
import { getUIText } from "../uiTranslations";
import { WorkspaceIcon } from "./WorkspaceShell";
import { ActivityLayout, Picture, ResourceState, SpeakButton } from "./MindActivityUI";
import { instructions, localized, mindText } from "./mindActivityContent";
import { mindFetch, patientPath, recordEngagement, useMindAsset, useMindAudio, useMindResource } from "./mindActivityServices";

export const itemPath = (patientId, id, asset) => patientPath(patientId, `content/${id}${asset ? `/${asset}` : ""}`);
const clock = (value) => `${Math.floor((value || 0) / 60)}:${String(Math.floor((value || 0) % 60)).padStart(2, "0")}`;

export function MusicPlayer({ item, patientId, language, audio, onPlay = () => {} }) {
  const asset = useMindAsset(item.hasAudio ? itemPath(patientId, item._id, "audio") : null);
  const player = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.65);
  const { playElement, stop } = audio;
  useEffect(() => () => { stop(); }, [stop]);
  useEffect(() => { if (player.current) player.current.volume = volume; }, [volume, asset?.url]);
  const toggle = () => {
    if (!player.current) return;
    if (playing) stop();
    else playElement(player.current, item.title);
  };
  return <div className="mind-player">
    {asset?.failed && <p role="status">{navigator.onLine ? mindText("audioUnavailable", language) : missingText(language)}</p>}
    {asset?.url && <audio ref={player} src={asset.url} preload="metadata"
      onPlay={() => { setPlaying(true); onPlay(); }} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
      onTimeUpdate={(event) => setProgress(event.currentTarget.currentTime)}
      onLoadedMetadata={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)} />}
    <button className="workspace-primary" type="button" onClick={toggle} disabled={!asset?.url}>
      <WorkspaceIcon name={playing ? "pause" : "play"} />{playing ? mindText("pause", language) : getUIText(language, "workspacePlay")}
    </button>
    <label className="mind-range">{getUIText(language, "activityProgress")} <span>{clock(progress)} / {clock(duration)}</span>
      <input type="range" min="0" max={duration || 1} step=".1" value={progress} disabled={!duration}
        onChange={(event) => { const value = Number(event.target.value); player.current.currentTime = value; setProgress(value); }} />
    </label>
    <label className="mind-range">{mindText("volume", language)}<input type="range" min="0" max="1" step=".05" value={volume} onChange={(event) => setVolume(Number(event.target.value))} /></label>
  </div>;
}

export default function MindMediaActivity({ activity, patientId, language, onBack, autoVoice = false, guided = false }) {
  const kind = activity === "music" ? "music" : "memory";
  const resource = useMindResource(patientPath(patientId, `content?kind=${kind}`));
  const [index, setIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const audio = useMindAudio(language, guided ? undefined : patientId);
  const { announce, stop } = audio;
  const [introDone, setIntroDone] = useState(!autoVoice);
  useEffect(() => {
    if (autoVoice) announce(localized(instructions[activity], language), () => setIntroDone(true));
    return stop;
  }, [activity, announce, autoVoice, language, stop]);
  const items = (resource.data?.items || []).filter(item => !guided || !item.hidden);
  const item = items[index] || items[0];
  const started = useRef(null);
  const hasContent = Boolean(item);
  useEffect(() => {
    if (activity !== "music" && hasContent && !started.current) started.current = Date.now();
  }, [activity, hasContent]);
  useEffect(() => () => {
    if (!guided && started.current) recordEngagement(patientId, activity, started.current);
    started.current = null;
  }, [activity, patientId, guided]);

  const hide = async () => {
    if (!window.confirm(getUIText(language, "confirmRemove"))) return;
    try {
      await mindFetch(itemPath(patientId, item._id), { method: "DELETE" });
      audio.stop();
      setIntroDone(true);
      setIndex(0);
      resource.reload();
    } catch (error) { setNotice(error.message); }
  };
  const move = (next) => { setIntroDone(true); audio.stop(); setIndex(next); };

  return <ActivityLayout activity={activity} language={language} onBack={onBack} audio={audio}>
    {notice && <p role="status" className="mind-notice">{notice}</p>}
    {!resource.data ? <ResourceState resource={resource} language={language} />
      : !item ? <p className="mind-notice">{mindText("mediaEmpty", language)}</p> : <section className="mind-passive">
        <Picture name="music" photoPath={item.hasPhoto ? itemPath(patientId, item._id, "photo") : null} language={language} />
        {item.title && <h2>{item.title}</h2>}
        {item.dateLabel && <p>{item.dateLabel}</p>}
        {item.description && <p>{item.description}</p>}
        {activity === "music"
          ? <MusicPlayer key={item._id} item={item} patientId={patientId} language={language} audio={audio} onPlay={() => { started.current ||= Date.now(); }} />
          : <MemoryNarration ready={introDone} key={item._id} item={item} patientId={patientId} language={language} audio={audio} />}
        <div className="mind-actions">
          <button className="workspace-outline" type="button" disabled={!index} onClick={() => move(index - 1)}>← {getUIText(language, "previous")}</button>
          {!guided && activity === "memoryLane" && <button className="workspace-outline" type="button" onClick={hide}>{getUIText(language, "remove")}</button>}
          <button className="workspace-primary" type="button" disabled={index >= items.length - 1} onClick={() => move(index + 1)}>{getUIText(language, "next")} →</button>
        </div>
      </section>}
  </ActivityLayout>;
}

export function MemoryNarration({ ready = true, item, patientId, language, audio }) {
  const asset = useMindAsset(item.hasAudio ? itemPath(patientId, item._id, "audio") : null);
  const text = [item.title, item.description].filter(Boolean).join(". ");
  const { speak, stop } = audio;
  useEffect(() => {
    if (!ready) return;
    if (!item.hasAudio || asset?.failed) speak(text);
    else if (asset?.url) speak(text, undefined, asset.url);
    return () => { stop(); };
  }, [ready, text, item.hasAudio, asset?.url, asset?.failed, speak, stop]);
  const canPlay = Boolean(text || asset?.url);
  return <>
    {asset?.failed && <p className="mind-notice" role="status">{navigator.onLine ? mindText("audioUnavailable", language) : missingText(language)}</p>}
    {canPlay && <SpeakButton label={mindText("listen", language)} onClick={() => speak(text, undefined, asset?.url)} />}
  </>;
}
