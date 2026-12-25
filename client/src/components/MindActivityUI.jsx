import PatientBack from "./PatientBack";
import {missing,missingText} from "../activityOffline";
import { mindTypes as patientActivities } from "../utils/mindSessions";
import { routineText } from "./dailyRoutineContent";
import { useCallback, useEffect, useRef, useState } from "react";
import { WorkspaceIcon } from "./WorkspaceShell";
import { getUIText } from "../uiTranslations";
import { activityExplanations, activities, imageFor, instructions, localized, mindText } from "./mindActivityContent";
import { useMindAsset, useMindAudio } from "./mindActivityServices";
import "./MindActivities.css";

export function Picture({ name, photoPath, label, language }) {
  const asset = useMindAsset(photoPath);
  if (photoPath) {
    if (asset?.failed && !navigator.onLine) return <span role="status">{missingText(language)}</span>;
    if (asset?.failed) return <span className="mind-picture-placeholder" role="img" aria-label={mindText("photoUnavailable", language)}><WorkspaceIcon name="person" size={46} /></span>;
    if (!asset?.url) return <span className="mind-picture-placeholder" role="status">{getUIText(language, "loading")}</span>;
    return <img className="mind-picture" src={asset.url} alt={label || ""} />;
  }
  if (name === "colours") return <span className="mind-colour-illustration" aria-hidden="true"><i /><i /><i /></span>;
  if (["red", "blue", "yellow", "circle", "square", "triangle"].includes(name))
    return <span className={`mind-shape mind-shape-${name}`} role="img" aria-label={label} />;
  return <img className="mind-picture" src={imageFor(name)} alt={label || ""} />;
}

export function SpeakButton({ label, onClick, compact = false }) {
  return <button type="button" className={`workspace-outline${compact ? " mind-icon-button" : ""}`} onClick={onClick} aria-label={label}>
    <WorkspaceIcon name="speaker" size={24} />{!compact && label}
  </button>;
}

export function ActivityLayout({ activity, language, onBack, audio, children }) {
  const title = localized(activities[activity], language);
  const [paused, setPaused] = useState(false);
  return <main className="mind-page">
    <header className="mind-toolbar">
      <PatientBack className="workspace-outline" type="button" onClick={onBack}>← {getUIText(language, "back")}</PatientBack>
      <h1>{title}</h1>
      <div className="mind-actions">
        {!paused && <SpeakButton label={getUIText(language, "routinePlayInstructions")} onClick={() => audio.speak(localized(instructions[activity], language))} />}
        <button type="button" className="workspace-outline" onClick={() => { audio.suspend(!paused); setPaused(!paused); }}>
          <WorkspaceIcon name={paused ? "play" : "pause"} />
          {paused ? getUIText(language, "continue") : mindText("pause", language)}
        </button>
      </div>
    </header>
    {audio.unavailable && <p className="mind-notice" role="status">{mindText("audioUnavailable", language)}</p>}
    {paused && <p className="mind-notice" role="status">{mindText("paused", language)}</p>}
    <div hidden={paused}>{children}</div>
  </main>;
}

export function ActivityCard({ id, language, audio, start, disabledReason, recommended }) {
  const [title, description] = [localized(activities[id], language), localized(instructions[id], language)];
  return <article className="mind-activity-card">
    <button type="button" className="mind-card-cover" onClick={start} disabled={Boolean(disabledReason)} aria-label={title}>
      <Picture name={activities[id][3]} />
    </button>
    <div className="mind-card-body">
      <h3>{title}</h3>
      <p>{description}</p>
      {recommended && <strong>{mindText("recommended", language)}</strong>}
      {disabledReason && <p>{disabledReason}</p>}
      <div className="mind-actions">
        <SpeakButton compact label={`${mindText("listen", language)} · ${title}`} onClick={() => audio.speak(`${title}. ${description}`)} />
        <button type="button" className="workspace-primary" onClick={start} disabled={Boolean(disabledReason)}>
          <WorkspaceIcon name="play" />{getUIText(language, "start")}
        </button>
      </div>
    </div>
  </article>;
}

const voiceLabel = ["Voice explanations", "స్వయంచాలక వాయిస్ వివరణలు", "अपने आप बोलकर समझाएँ"];



function DashboardActivity({ id, language, start, explain, leave }) {
  const title = localized(activities[id], language);
  const description = id === "familyFamiliarity" && language === "en-IN"
    ? "Look at your loved ones and recognize familiar faces."
    : localized(id === "routineRecall" ? routineText.choose : activityExplanations[id], language);
  const touch = useRef(false);
  return <article className="mind-activity-card" data-activity={id}
    onPointerDown={event => { touch.current = event.pointerType !== "mouse"; }}
    onPointerEnter={event => { touch.current = event.pointerType === "touch"; }}
    onMouseEnter={event => {
      if (!event.nativeEvent.sourceCapabilities?.firesTouchEvents && !touch.current) explain(id);
    }}
    onMouseLeave={() => leave(id)}
    onFocus={event => { if (event.target.matches(":focus-visible")) explain(id); }}
    onBlur={() => leave(id)}>
    <div className="activity-story" onClick={() => {
      if (touch.current || window.matchMedia("(hover: none)").matches) explain(id, true);
      touch.current = false;
    }}>
      <div className="activity-art" aria-hidden="true" />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
    <button type="button" className="workspace-primary" onClick={start}
      aria-label={getUIText(language, "start") + " · " + title}>
      <WorkspaceIcon name="play" />{getUIText(language, "start")}
    </button>
  </article>;
}

export function MindActivitiesDashboard({ language, onSelect, patientId, voiceBusy, enabled = true, onVoiceChange }) {
  const { announce, stop, unavailable } = useMindAudio(language, patientId);
  const current = useRef(null);
  const cancel = useCallback(() => {
    clearTimeout(current.current?.timer);
    current.current = null;
    stop();
  }, [stop]);
  useEffect(() => {
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
      cancel();
    };
  }, [cancel, language, enabled, voiceBusy]);
  function explain(id, immediate = false) {
    if (!enabled || voiceBusy || (!immediate && current.current?.id === id)) return;
    cancel();
    const read = () => announce(id === "routineRecall"
      ? localized(routineText.choose, language)
      : localized(activities[id], language) + ". " + localized(activityExplanations[id], language));
    current.current = { id, timer: immediate ? null : setTimeout(read, 500) };
    if (immediate) read();
  }
  function leave(id) {
    if (current.current?.id === id) cancel();
  }
  return <section className="mind-dashboard" aria-labelledby="mind-dashboard-title">
    <div className="mind-welcome">
      <h2 id="mind-dashboard-title">{getUIText(language,"cognitiveActivities")}</h2>
      <label className="activity-voice-setting">
        <input type="checkbox" role="switch" checked={enabled} onChange={event => {
          cancel();
          onVoiceChange(event.target.checked);
        }} />
        {localized(voiceLabel, language)}
      </label>
    </div>
    {unavailable && <p className="mind-notice" role="status">{mindText("audioUnavailable", language)}</p>}
    <div className="mind-card-grid">
      {patientActivities.map(id => <DashboardActivity key={id} id={id} language={language}
        explain={explain} leave={leave}
        start={() => { cancel(); onSelect(id); }} />)}
    </div>
  </section>;
}

export function Progress({ count, step, language }) {
  return <ol className="mind-progress" aria-label={getUIText(language, "activityProgress")}>
    {Array.from({ length: count }, (_, index) => (
      <li key={index} aria-current={index === step ? "step" : undefined}>
        <span role="img" aria-label={getUIText(language, index < step ? "routineStepComplete" : "routineStep", { step: index + 1 })}>
          {index < step ? <WorkspaceIcon name="check" /> : index + 1}
        </span>
      </li>
    ))}
  </ol>;
}

export function Choice({ visual, language, onChoose, answer, hint, disabled, audio, covered, photoOnly }) {
  return <div className="mind-choice" data-answer={answer} data-hint={hint || undefined}>
    <button className="mind-choice-main" type="button" onClick={onChoose} disabled={disabled} aria-label={covered ? visual.coverLabel : visual.label}>
      {covered ? <span className="mind-card-back" aria-hidden="true">?</span> : <Picture name={visual.image} photoPath={visual.photoPath} language={language} />}
      {!covered && !photoOnly && <span className="mind-choice-label">{visual.label}</span>}
      {answer === "correct" && <span className="mind-choice-mark"><WorkspaceIcon name="check" size={26} /></span>}
      {answer === "retry" && <span className="mind-choice-mark mind-retry-mark"><WorkspaceIcon name="replay" size={24} /></span>}
    </button>
    {!covered && audio && !photoOnly && <SpeakButton compact label={`${mindText("listen", language)} · ${visual.label}`} onClick={() => audio.speak(visual.label)} />}
  </div>;
}

export function Completion({ language, replay, onBack, saved }) {
  return <section className="mind-completion">
    <div className="mind-success-image"><Picture name="guide" /><span className="mind-choice-mark"><WorkspaceIcon name="check" size={34} /></span></div>
    <h2>{mindText("correct", language)}</h2>
    {saved === false && <p role="status">{mindText("savedOffline", language)}</p>}
    <div className="mind-actions">
      <button className="workspace-primary" type="button" onClick={replay}><WorkspaceIcon name="replay" />{mindText("replay", language)}</button>
      <button className="workspace-outline" type="button" onClick={onBack}><WorkspaceIcon name="home" />{mindText("home", language)}</button>
    </div>
  </section>;
}

export function ResourceState({ resource, language }) {
  return <div className="mind-notice" role="status">
    {resource.error ? <><p>{resource.error===missing ? missingText(language) : getUIText(language, "unableToLoad")}</p><button className="workspace-outline" type="button" onClick={resource.reload}>{getUIText(language, "retry")}</button></> : getUIText(language, "loading")}
  </div>;
}
