import { useEffect, useRef, useState } from "react";
import { getUIText } from "../uiTranslations";
import { WorkspaceIcon } from "./WorkspaceShell";
import { ActivityLayout, Choice, Completion, Picture, Progress, SpeakButton } from "./MindActivityUI";
import { mindText, objectName, shuffle, soundFor } from "./mindActivityContent";
import { patientPath, saveMindSession, useMindAsset, useMindAudio, useMindResource } from "./mindActivityServices";

const everyday = ["cup", "toothbrush", "shoe", "telephone", "key", "tap"];
const associations = [["toothbrush", "toothpaste", "sock", "key"], ["lock", "key", "toothpaste", "saucer"], ["cup", "saucer", "lock", "shoe"], ["shoe", "sock", "cup", "lock"]];
const soundSources = ["telephone", "doorbell", "tap"];

function createQuestions(activity, level) {
  const available = activity === "listenAndFind" ? soundSources : everyday;
  if (activity === "association") return shuffle(associations).map(([target, correct, ...distractors]) => ({
    target, correct, choices: shuffle([correct, ...shuffle(distractors).slice(0, level === 1 ? 1 : 2)]),
  }));
  return shuffle(available).slice(0, 5).map((correct) => ({
    sound: activity === "listenAndFind" ? correct : null,
    correct,
    choices: shuffle([correct, ...shuffle(available.filter((entry) => entry !== correct)).slice(0, level === 1 ? 1 : level === 2 ? 2 : 3)]),
  }));
}

const timeSince = (started) => Math.max(0, Math.round((Date.now() - started) / 1000));

export function DifficultySelector({ selected, maximum, onChange, language }) {
  return <label className="mind-difficulty">{mindText("difficulty", language)}
    <select value={selected} onChange={(event) => onChange(Number(event.target.value))}>
      {[1, 2, 3].slice(0, maximum).map((value) => <option value={value} key={value}>{mindText(`easy${value - 1}`, language)}</option>)}
    </select>
  </label>;
}

export default function MindPictureActivity({ activity, patientId, language, onBack }) {
  const settings = useMindResource(patientPath(patientId, "settings"));
  const maximum = settings.data?.settings?.difficulty || 2;
  const [chosenLevel, setChosenLevel] = useState(null);
  const audio = useMindAudio(language);
  const level = Math.min(chosenLevel ?? maximum, maximum);
  if (!settings.data && !settings.error) return <ActivityLayout activity={activity} language={language} onBack={onBack} audio={audio}><p role="status">{getUIText(language, "loading")}</p></ActivityLayout>;
  const controls = <div className="mind-settings">
    <DifficultySelector selected={level} maximum={maximum} onChange={setChosenLevel} language={language} />
  </div>;

  return <ActivityLayout activity={activity} language={language} onBack={onBack} audio={audio}>
    {controls}
    <PictureQuiz key={level} makeQuestions={() => createQuestions(activity, level)}
      mode={activity} activity={activity} level={level} patientId={patientId} language={language} onBack={onBack} audio={audio} />
  </ActivityLayout>;
}

export function PictureQuiz({ makeQuestions, activity, mode, level, patientId, language, onBack, audio, nameFor, visualFor, narrationFor, correctFeedback, nameAudioFor, photoOnly = false }) {
  const [questions, setQuestions] = useState(makeQuestions);
  const [step, setStep] = useState(0);
  const [attempt, setAttempt] = useState(null);
  const [judged, setJudged] = useState(false);
  const [feedbackKind, setFeedbackKind] = useState("");
  const [hint, setHint] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const [complete, setComplete] = useState(false);
  const [saved, setSaved] = useState(null);
  const totals = useRef({ correct: 0, attempts: 0, seconds: 0, skipped: 0, hints: 0 });
  const started = useRef(Date.now());
  const questionStarted = useRef(Date.now());
  const finished = useRef(false);
  const nextButton = useRef(null);
  const question = questions[step];
  const label = (choice) => nameFor ? nameFor(choice) : objectName(choice, language);
  const visual = (choice) => visualFor ? visualFor(choice) : { image: choice, label: label(choice) };
  const prompt = narrationFor ? narrationFor(question.correct) : mindText({
    objectRecognition: "find", association: "together", listenAndFind: "sound",
  }[activity], language, { name: label(question.target || question.correct) });
  const { speak, stop, playElement } = audio;
  const targetName = photoOnly ? label(question.correct) : undefined;
  const nameAudioPath = nameAudioFor?.(question.correct);
  const nameAudio = useMindAsset(nameAudioPath);
  const nameAudioUrl = nameAudio?.url;
  const feedbackText = (kind) => {
    if (kind === "correct" && correctFeedback) return correctFeedback(question.correct);
    if (kind === "reveal") return `${mindText("reveal", language)} ${label(question.correct)}.`;
    if (kind === "hint") return label(question.correct);
    return kind ? mindText(kind, language) : "";
  };
  const feedback = feedbackText(feedbackKind);

  useEffect(() => {
    if (nameAudioPath && !nameAudioUrl && !nameAudio?.failed) return;
    questionStarted.current = Date.now();
    speak(prompt, undefined, undefined, targetName && { lead: "instruction-findLovedOne", name: targetName, url: nameAudioUrl });
  }, [question, prompt, speak, targetName, nameAudioPath, nameAudioUrl, nameAudio?.failed]);
  useEffect(() => { if (judged) nextButton.current?.focus(); }, [judged]);

  const playSound = () => {
    const recording = new Audio(soundFor(question.sound));
    recording.volume = volume;
    playElement(recording, prompt);
  };
  const choose = (choice) => {
    if (judged || finished.current) return;
    const correct = choice === question.correct;
    if (attempt === null) {
      totals.current.attempts += 1;
      totals.current.seconds += (Date.now() - questionStarted.current) / 1000;
      if (correct) totals.current.correct += 1;
    }
    setAttempt(choice);
    setJudged(correct);
    const kind = correct ? "correct" : "retry";
    setFeedbackKind(kind);
    speak(feedbackText(kind), correct && !correctFeedback ? "routineVoiceCorrect" : !correct ? "routineVoiceRetry" : undefined,
      undefined, correct && targetName ? { lead: "correct", name: targetName, url: nameAudioUrl } : undefined);
  };
  const help = (reveal) => {
    if (judged) return;
    totals.current.hints += 1;
    setHint(true);
    if (reveal) {
      setJudged(true);
      if (attempt === null) totals.current.skipped += 1;
    }
    const kind = reveal ? "reveal" : "hint";
    setFeedbackKind(kind);
    speak(feedbackText(kind), undefined, undefined, targetName && { lead: "instruction-findLovedOne", name: targetName, url: nameAudioUrl });
  };
  const advance = (skipped = false) => {
    if ((!judged && !skipped) || finished.current) return;
    if (skipped) totals.current.skipped += 1;
    if (step + 1 < questions.length) {
      setStep(step + 1);
      setAttempt(null);
      setJudged(false);
      setFeedbackKind("");
      setHint(false);
      return;
    }
    finished.current = true;
    setComplete(true);
    speak(mindText("correct", language), "routineVoiceCorrect");
    const { attempts, correct, seconds, skipped: skippedQuestions, hints } = totals.current;
    const score = attempts ? Math.round(100 * correct / attempts) : 0;
    saveMindSession({ patientId, gameType: activity, activityMode: mode, difficulty: level, score, accuracy: score,
      totalQuestions: attempts || questions.length, correctAnswers: correct, averageResponseTime: attempts ? seconds / attempts : 0,
      durationSeconds: timeSince(started.current), hintsUsed: hints, skippedQuestions, completed: attempts > 0, playedOffline: false, synced: true }).then(setSaved);
  };
  const restart = () => {
    stop();
    finished.current = false;
    totals.current = { correct: 0, attempts: 0, seconds: 0, skipped: 0, hints: 0 };
    started.current = Date.now();
    setQuestions(makeQuestions());
    setStep(0); setAttempt(null); setJudged(false); setHint(false); setFeedbackKind(""); setComplete(false); setSaved(null);
  };
  if (complete) return <Completion language={language} onBack={onBack} replay={restart} saved={saved} />;

  return <>
    <Progress count={questions.length} step={step} language={language} />
    <section className="mind-prompt">
      {question.target && <div className="mind-target"><Picture name={question.target} label={label(question.target)} language={language} /></div>}
      <div><h2>{prompt}</h2><SpeakButton label={mindText("listen", language)} onClick={() => speak(prompt, undefined, undefined,
        targetName && { lead: "instruction-findLovedOne", name: targetName, url: nameAudioUrl })} /></div>
      {question.sound && <div className="mind-sound">
        <SpeakButton label={getUIText(language, "routineReplayQuestion")} onClick={playSound} />
        <div className="mind-waveform" data-playing={audio.playing} aria-hidden="true">{[10, 22, 14, 38, 26, 46, 20, 32, 14, 24, 10].map((height, index) => <i key={index} style={{ "--height": `${height}px` }} />)}</div>
        <label>{mindText("volume", language)} <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => setVolume(Number(event.target.value))} /></label>
      </div>}
    </section>
    {audio.caption && audio.caption !== prompt && audio.caption !== feedback && <p className="mind-caption">{audio.caption}</p>}
    <div className="mind-choices" role="group" aria-label={prompt}>
      {question.choices.map((choice, index) => <Choice key={choice} visual={photoOnly ? { ...visual(choice), label: getUIText(language, "mindPhotoChoice", { number: index + 1 }) } : visual(choice)}
        language={language} audio={audio} photoOnly={photoOnly} onChoose={() => choose(choice)}
        disabled={judged} hint={hint && choice === question.correct}
        answer={judged && choice === question.correct ? "correct" : !judged && attempt === choice ? "retry" : undefined} />)}
    </div>
    <div className="mind-feedback" role="status">{feedback && <><WorkspaceIcon name={judged ? "check" : "replay"} />{feedback}</>}</div>
    <div className="mind-actions">
      <button type="button" className="workspace-outline" disabled={judged} onClick={() => help(false)}>{mindText("hint", language)}</button>
      <button type="button" className="workspace-outline" disabled={judged} onClick={() => help(true)}>{mindText("answer", language)}</button>
      <button type="button" className="workspace-outline" disabled={judged} onClick={() => advance(true)}>{mindText("skip", language)}</button>
      <button type="button" className="workspace-primary" ref={nextButton} disabled={!judged} onClick={() => advance()}>{getUIText(language, "next")} →</button>
    </div>
  </>;
}
