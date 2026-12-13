import { useCallback, useEffect, useState } from "react";
import { getUIText } from "../uiTranslations";
import { ActivityCard, ActivityLayout, Picture, ResourceState, SpeakButton } from "./MindActivityUI";
import { DifficultySelector, PictureQuiz } from "./MindPictureActivities";
import { activities, instructions, localized, mindText, shuffle } from "./mindActivityContent";
import { patientPath, recordEngagement, useMindAsset, useMindAudio, useMindResource } from "./mindActivityServices";

const photoPath = (id) => `/api/familiar-people/photo/${id}`;
const describe = (person, language) => mindText(person.relationship ? "personRelation" : "person", language, person);

export default function FamilyFamiliarityTraining({ onBack, language = "en-IN", patientId, autoVoice = false, guided = false }) {
  const [mode, setMode] = useState(guided ? "rememberTogether" : null);
  const [chosenLevel, setChosenLevel] = useState(null);
  const peopleResource = useMindResource(`/api/familiar-people/${patientId}`);
  const settings = useMindResource(patientPath(patientId, "settings"));
  const audio = useMindAudio(language, guided ? undefined : patientId);
  const { announce, stop } = audio;
  useEffect(() => {
    if (autoVoice && !mode) announce(localized(instructions.familyFamiliarity, language));
    return stop;
  }, [announce, autoVoice, mode, language, stop]);
  const people = peopleResource.data?.people || [];
  const recognitionPeople = people.filter((person, index) => people.findIndex((other) =>
    other.name.trim().toLocaleLowerCase() === person.name.trim().toLocaleLowerCase()) === index);
  const recognitionAllowed = settings.data?.settings?.recognitionEnabled === true;
  const recognitionReason = !settings.data ? getUIText(language, settings.error ? "unableToLoad" : "loading")
    : !recognitionAllowed ? mindText("recognitionOff", language)
      : recognitionPeople.length < 2 ? mindText("recognitionEmpty", language) : "";
  const changeMode = (next) => { audio.stop(); setMode(next); };
  const current = mode === "findLovedOne" && !recognitionReason ? mode : mode === "rememberTogether" ? mode : null;
  const maximum = settings.data?.settings?.difficulty || 2;
  const level = Math.min(chosenLevel ?? maximum, maximum);
  const personById = (id) => recognitionPeople.find((person) => person._id === id);

  return <ActivityLayout activity={current || "familyFamiliarity"} language={language} audio={audio} onBack={current && !guided ? () => changeMode(null) : onBack}>
    {!peopleResource.data ? <ResourceState resource={peopleResource} language={language} />
      : !people.length ? <p className="mind-notice">{mindText("familyEmpty", language)}</p>
        : current === "rememberTogether" ? <RememberTogether people={people} patientId={guided ? null : patientId} language={language} audio={audio} />
          : current === "findLovedOne" ? <>
            <button className="workspace-outline" type="button" onClick={() => changeMode("rememberTogether")}>
              {getUIText(language, "back")} · {localized(activities.rememberTogether, language)}
            </button>
            <DifficultySelector selected={level} maximum={maximum} onChange={setChosenLevel} language={language} />
            <PictureQuiz key={level} activity="familyFamiliarity" mode="findLovedOne" level={level} patientId={patientId} language={language}
              onBack={() => changeMode(null)} audio={audio} photoOnly nameFor={(id) => personById(id).name}
              nameAudioFor={(id) => personById(id).nameAudio?.mimeType ? `/api/familiar-people/name-audio/${id}` : null}
              narrationFor={(id) => {
                const person = personById(id);
                return mindText(person.relationship ? "findRelation" : "find", language, person);
              }}
              correctFeedback={(id) => `${mindText("correct", language)} ${describe(personById(id), language)}`}
              visualFor={(id) => ({ label: personById(id).name, photoPath: photoPath(id) })}
              makeQuestions={() => shuffle(recognitionPeople).slice(0, 5).map(({ _id }) => ({
                correct: _id,
                choices: shuffle([_id, ...shuffle(recognitionPeople.filter((person) => person._id !== _id))
                  .slice(0, level === 1 ? 1 : 2).map((person) => person._id)]),
              }))} />
          </> : <div className="mind-card-grid mind-mode-grid">
            <ActivityCard id="rememberTogether" language={language} audio={audio} recommended start={() => changeMode("rememberTogether")} />
            <ActivityCard id="findLovedOne" language={language} audio={audio} disabledReason={recognitionReason} start={() => changeMode("findLovedOne")} />
          </div>}
  </ActivityLayout>;
}

function RememberTogether({ people, language, patientId, audio }) {
  const [index, setIndex] = useState(0);
  const person = people[index] || people[0];
  useEffect(() => {
    const started = Date.now();
    return () => { if (patientId) recordEngagement(patientId, "rememberTogether", started); };
  }, [patientId]);
  return <section className="mind-passive">
    <LovedOnePhoto key={person._id} person={person} language={language} audio={audio} />
    <div className="mind-actions">
      <button className="workspace-outline" type="button" disabled={!index} onClick={() => setIndex(index - 1)}>← {getUIText(language, "previous")}</button>
      <button className="workspace-primary" type="button" disabled={index >= people.length - 1} onClick={() => setIndex(index + 1)}>{getUIText(language, "next")} →</button>
    </div>
  </section>;
}

function LovedOnePhoto({ person, language, audio }) {
  const { speak, stop } = audio;
  const narration = describe(person, language);
  const path = person.nameAudio?.mimeType ? `/api/familiar-people/name-audio/${person._id}` : null;
  const recording = useMindAsset(path);
  const loading = Boolean(path && !recording);
  const listen = mindText("listen", language);
  const replay = useCallback(() => {
    if (loading) return;
    if (recording?.url) speak(narration, undefined, recording.url);
    else speak(narration, undefined, undefined, { lead: "remember-introduction", name: person.name });
  }, [loading, recording, narration, person.name, speak]);

  useEffect(() => {
    replay();
    return stop;
  }, [replay, stop]);

  return <>
    <button className="loved-photo-play" type="button" disabled={loading}
      aria-label={listen + " · " + person.name} onClick={replay}>
      <Picture photoPath={photoPath(person._id)} label={person.name} language={language} />
    </button>
    <h2>{person.name}</h2>
    {person.relationship && <p>{person.relationship}</p>}
    {loading ? <span role="status">{getUIText(language, "loading")}</span>
      : <SpeakButton label={listen} onClick={replay} />}
  </>;
}
