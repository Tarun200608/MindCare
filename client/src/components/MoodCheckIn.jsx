import { useEffect, useRef, useState } from "react";
import { API_URL } from "../api";
import { WorkspaceIcon } from "./WorkspaceShell";
import moodHero from "../assets/mood-checkin-hero.png";
import FacialMoodDetection from "./FacialMoodDetection";
import { getUIText } from "../uiTranslations";

function MoodCheckIn({ language = "en-IN" }) {
  const t = (key) => getUIText(language, key);
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyStatus, setHistoryStatus] = useState("loading");
  const savingRef = useRef(false);
  const patientId = JSON.parse(localStorage.getItem("mindset_ner_user") || "null")?.patientId;
  const token = localStorage.getItem("mindset_ner_token");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/api/moods/${patientId}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error();
      const { moods } = await response.json();
      if (controller.signal.aborted) return;
      setHistory((current) => [...current, ...moods]);
      setHistoryStatus("ready");
    }).catch(() => {
      if (!controller.signal.aborted) setHistoryStatus("unableToLoad");
    });
    return () => controller.abort();
  }, [patientId, token]);

  const moods = [
    {
      id: "happy",
      emoji: "😊",
      label: t("moodHappy"),
    },
    {
      id: "okay",
      emoji: "🙂",
      label: t("moodOkay"),
    },
    {
      id: "neutral",
      emoji: "😐",
      label: t("moodNeutral"),
    },
    {
      id: "worried",
      emoji: "😟",
      label: t("moodWorried"),
    },
    {
      id: "sad",
      emoji: "😢",
      label: t("moodSad"),
    },
  ];

  const handleDetectedMood = async ({ moodId }) => {
    const detectedMood = moods.find((mood) => mood.id === moodId);
    if (!detectedMood || savingRef.current) return false;

    savingRef.current = true;
    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/moods`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          patientId,
          mood: detectedMood.id,
          label: detectedMood.label,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save mood");
      }

      const { moodEntry } = await response.json();
      setHistory((current) => [moodEntry, ...current]);
      window.dispatchEvent(new Event("mindcare:mood-saved"));
      return true;
    } catch (error) {
      console.error("Mood save error:", error);
      alert(t("unableToSaveFeeling"));
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const today = new Date();
  const latestByDay = new Map();
  for (const entry of history) {
    const date = new Date(entry.createdAt);
    const key = date.toDateString();
    if (!latestByDay.has(key) || date > new Date(latestByDay.get(key).createdAt)) latestByDay.set(key, entry);
  }
  const recentDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index - 6);
    const mood = moods.find(({ id }) => id === latestByDay.get(date.toDateString())?.mood);
    return { date, mood };
  });

  return (
    <section className="dashboard-mood" aria-label={t("moodCheckIn")}>
        <header className="wellbeing-heading">
          <span className="workspace-activity-icon"><WorkspaceIcon name="smile" size={30} /></span>
          <div>
            <h2>{t("moodCheckInEyebrow")}</h2>
            <p>{t("moodCheckInTitle")}</p>
          </div>
        </header>
        <img className="wellbeing-art" src={moodHero} alt="" />

        <FacialMoodDetection onDetected={handleDetectedMood} isSaving={saving} />

        <details className="dashboard-history">
          <summary>{t("moodHistoryTitle")}</summary>
          <p>{t("moodHistorySubtitle")}</p>
          {historyStatus === "ready" ? (
            <ul className="mood-history-days">
              {recentDays.map(({ date, mood }) => (
                <li key={date.toDateString()} data-mood={mood?.id}
                  title={`${date.toLocaleDateString(language)} · ${mood?.label || t("moodNoCheckIn")}`}>
                  <strong>{date.toLocaleDateString(language, { weekday: "short" })}</strong>
                  <span role="img" aria-label={mood?.label || t("moodNoCheckIn")}>{mood?.emoji || "–"}</span>
                </li>
              ))}
            </ul>
          ) : <p role="status">{t(historyStatus)}</p>}
        </details>
    </section>
  );
}

export default MoodCheckIn;
