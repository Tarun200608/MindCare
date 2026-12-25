import {android,nativePush} from "../androidPush";
import {cachedSchedule,cacheSchedule,completeReminder,doneKeys} from "../offlinePatient";
import {patientScope} from "../offlineStore";
import ReminderImage from "./ReminderImage";
import {pick} from "../safety/words";
import { voicePlayer } from "../reminderVoice";
import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { API_URL } from "../api";
import { socket } from "../socket";
import { syncReminderNotifications } from "../reminderNotifications";
import { getUIText } from "../uiTranslations";

function PatientReminders({ language = "en-IN" }) {
  const t = (key) => getUIText(language, key);
  const [reminders, setReminders] = useState([]);
  const [activeReminder, setActiveReminder] = useState(null);

  // Timer that controls the 5-minute reminder window.
  const reminderTimerRef = useRef(null);

  // Timer that controls repeated voice announcements.
  const speechTimerRef = useRef(null);

  // Prevents the same occurrence from opening repeatedly.
  const shownReminderRef = useRef(null);

  // Keeps track of the currently active reminder independently
  // from React state.
  const activeReminderRef = useRef(null);

  // True while an announcement is being created or played. Some browsers do
  // not update speechSynthesis.speaking immediately, so this prevents a
  // second utterance from being queued during that small gap.
  const isSpeakingRef = useRef(false);

  const scope = patientScope();
  const completedRemindersRef = useRef(new Set());
  const savingCompletion = useRef(false);
  const requestVersion = useRef(0);
  const [saveError,setSaveError] = useState(false);
  const activeDay = useRef("");
  const user = JSON.parse(localStorage.getItem("mindset_ner_user") || "null");

  const patientId = user?.patientId;
  const token = localStorage.getItem("mindset_ner_token");

  const loadReminders = async () => {
    if (!patientId || !token) {
      return;
    }

    const version = ++requestVersion.current;
    if (scope) {
      const keys = await doneKeys(scope).catch(()=>[]);
      keys.forEach(key=>completedRemindersRef.current.add(key));
      const cached = await cachedSchedule(scope).catch(()=>null);
      if (version !== requestVersion.current || scope!==patientScope()) return;
      if (cached) setReminders(current=>current.length ? current : cached);
      if (!navigator.onLine) return;
    }
    try {
      const response = await fetch(
        `${API_URL}/api/reminders/${patientId}?medication=1`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error(`Unable to load reminders (${response.status})`);
      }

      const data = await response.json();

      if (version !== requestVersion.current || scope!==patientScope()) return;
      const currentReminders = data.reminders || [];
      setReminders(currentReminders);
      if (scope) cacheSchedule(scope,currentReminders).catch(()=>console.warn("Reminder storage unavailable"));
      window.dispatchEvent(new Event("mindset-ner:reminders-refreshed"));
      await syncReminderNotifications(currentReminders, language, user?.id || user?._id);
    } catch (error) {
      console.error("Failed to load patient reminders:", error);
    }
  };

  useEffect(() => {
    loadReminders();

    const handleFocus = () => loadReminders();

    const handleStorageChange = (event) => {
      if (event.key === "mindset_ner_reminders_updated") {
        loadReminders();
      }
    };

    window.addEventListener("mindset-ner:personal-reminder", loadReminders);
    window.addEventListener("online", handleFocus);
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("mindset-ner:personal-reminder", loadReminders);
      window.removeEventListener("online", handleFocus);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const getReminderIcon = (type) => {
    if (type === "medicine") {
      return "💊";
    }

    if (type === "hydration") {
      return "💧";
    }

    if (type === "daily_activity") {
      return "🌿";
    }

    if (type === "appointment") {
      return "🏥";
    }

    return "🔔";
  };

  const getReminderLabel = (type) => {
    if (type === "medicine") {
      return "Medicine";
    }

    if (type === "hydration") {
      return "Hydration";
    }

    if (type === "daily_activity") {
      return "Daily Activity";
    }

    if (type === "appointment") {
      return "Appointment";
    }

    return "Reminder";
  };

  const getReminderDisplayLabel = (type) => {
    if (type === "medicine") return t("medicine");
    if (type === "hydration") return t("hydration");
    if (type === "daily_activity") return t("dailyActivity");
    if (type === "appointment") return t("appointment");
    return t("reminder");
  };

  const localDay = date => `${date.getFullYear()}-${String(
      date.getMonth() + 1,
    ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  const getReminderKey = (reminder,date) => `${reminder._id}-${localDay(date)}-${reminder.scheduledTime}`;

  const isCorrectDateForReminder = (reminder, now) => {
    if (reminder.recurrence === "daily") {
      return true;
    }

    if (reminder.recurrence === "weekly") {
      if (reminder.daysOfWeek?.length > 0) {
        return reminder.daysOfWeek.includes(now.getDay());
      }

      return true;
    }

    if (reminder.recurrence === "once") {
      if (!reminder.scheduledDate) {
        return true;
      }

      const scheduledDate = new Date(reminder.scheduledDate);

      return (
        scheduledDate.getFullYear() === now.getFullYear() &&
        scheduledDate.getMonth() === now.getMonth() &&
        scheduledDate.getDate() === now.getDate()
      );
    }

    return false;
  };

  const player=useRef(null);
  const stopReminderVoice = () => {
    player.current?.stop();
    player.current=null;
    if (speechTimerRef.current) {
      clearInterval(speechTimerRef.current);
      speechTimerRef.current = null;
    }

    if (Capacitor.isNativePlatform()) {
      TextToSpeech.stop().catch((error) =>
        console.error("Failed to stop native reminder speech:", error),
      );
    } else if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    isSpeakingRef.current = false;
  };

  const speakReminder = async (reminder) => {
    if (!reminder) {
      return;
    }

    // Do not speak if this reminder is no longer active.
    if (
      !activeReminderRef.current ||
      activeReminderRef.current._id !== reminder._id
    ) {
      return;
    }

    if (isSpeakingRef.current) {
      return;
    }

    isSpeakingRef.current = true;
    if(reminder.hasVoice){
      const current=player.current ??= voicePlayer(reminder);
      try{
        await current.play();
        if(player.current===current)isSpeakingRef.current=false;
        return;
      }catch{
        if(player.current!==current)return;
        current.stop();
        player.current=null;
        // A missing or unplayable recording falls through to the existing voice.
      }
    }

    const text =
      (reminder.type==="medicine" ? t("medicine")+". " : `${getReminderLabel(reminder.type)} reminder. `) +
      `${reminder.title}. ` +
      `${reminder.description || ""}`;

    if (Capacitor.isNativePlatform()) {
      try {
        await TextToSpeech.stop();
        await TextToSpeech.speak({
          text,
          lang: reminder.type==="medicine" ? language : "en-IN",
          rate: 0.85,
          pitch: 1,
          volume: 1,
        });
      } catch (error) {
        console.error("Native reminder speech error:", error);
      } finally {
        isSpeakingRef.current = false;
      }
      return;
    }

    if (!("speechSynthesis" in window)) {
      isSpeakingRef.current = false;
      return;
    }

    // If browser speech is already playing, don't interrupt it.
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      isSpeakingRef.current = false;
      return;
    }

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = reminder.type==="medicine" ? language : "en-US";
    speech.rate = 0.85;
    speech.pitch = 1;
    speech.volume = 1;

    speech.onstart = () => {
      console.log("Reminder voice started:", text);
    };

    speech.onend = () => {
      isSpeakingRef.current = false;
    };

    speech.onerror = (event) => {
      isSpeakingRef.current = false;

      if (event.error !== "canceled" && event.error !== "interrupted") {
        console.error("Reminder speech error:", event.error);
      }
    };

    window.speechSynthesis.speak(speech);
  };

  useEffect(() => {
    const checkReminders = () => {
      if (android && document.hidden) return;
      // Never open another reminder while one is active.
      if (activeReminderRef.current) {
        return;
      }

      const now = new Date();

      const dueReminder = reminders.find((reminder) => {
        if (!reminder.active || !reminder.scheduledTime) {
          return false;
        }

        const [hours, minutes] = reminder.scheduledTime.split(":").map(Number);

        if (Number.isNaN(hours) || Number.isNaN(minutes)) {
          return false;
        }

        const scheduledToday = new Date();

        scheduledToday.setHours(hours, minutes, 0, 0);

        const difference = now.getTime() - scheduledToday.getTime();

        // Before scheduled time.
        if (difference < 0) {
          return false;
        }

        // Reminder is allowed to remain active
        // for exactly 5 minutes.
        if (difference >= 5 * 60 * 1000) {
          return false;
        }

        if (!isCorrectDateForReminder(reminder, now)) {
          return false;
        }

        const reminderKey = getReminderKey(reminder, now);

        // Already completed/acknowledged.
        if (reminder.medicationRecords?.some(row=>row.day===localDay(now) && row.time===reminder.scheduledTime && row.status==="completed") ||
            completedRemindersRef.current.has(reminderKey)) {
          return false;
        }

        return true;
      });

      if (!dueReminder) {
        return;
      }

      const reminderKey = getReminderKey(dueReminder, now);

      // Prevent duplicate activation.
      if (shownReminderRef.current === reminderKey) {
        return;
      }

      shownReminderRef.current = reminderKey;

      window.dispatchEvent(new Event("mindset-ner:release-microphone"));
      activeDay.current = localDay(now);
      setSaveError(false);
      activeReminderRef.current = dueReminder;

      setActiveReminder(dueReminder);

      // Give the patient exactly 5 minutes.
      const [dueHours, dueMinutes] = dueReminder.scheduledTime
        .split(":")
        .map(Number);
      const dueScheduledTime = new Date(now);

      dueScheduledTime.setHours(dueHours, dueMinutes, 0, 0);

      const timeRemaining = Math.max(
        0,
        5 * 60 * 1000 - (now.getTime() - dueScheduledTime.getTime()),
      );

      reminderTimerRef.current = setTimeout(
        async () => {
          // Stop voice.
          stopReminderVoice();

          // Clear active reminder.
          activeReminderRef.current = null;

          setActiveReminder(null);

          // Backend records the missed occurrence.
          try {
            const response = await fetch(
              `${API_URL}/api/reminders/${dueReminder._id}/missed`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              },
            );

            if (!response.ok) {
              const data = await response.json();

              throw new Error(
                data.message || "Failed to mark reminder as missed",
              );
            }

            console.log("Reminder automatically marked as missed");

            await loadReminders();
          } catch (error) {
            console.error("Failed to mark reminder as missed:", error);
          }
        },
        timeRemaining,
      );
    };

    checkReminders();

    document.addEventListener("visibilitychange",checkReminders);
    const checkInterval = setInterval(checkReminders, 10000);

    return () => {
      document.removeEventListener("visibilitychange",checkReminders);
      clearInterval(checkInterval);
    };
  }, [reminders]);

  // Only stop an active reminder when this component is actually unmounted.
  // Refreshing the reminders list must not stop its five-minute window.
  useEffect(() => {
    return () => {
      if (reminderTimerRef.current) {
        clearTimeout(reminderTimerRef.current);
        reminderTimerRef.current = null;
      }

      stopReminderVoice();
    };
  }, []);

  useEffect(() => {
    const handleReminderUpdate = (event) => {
      if (String(event.patientId) !== String(patientId)) return;

      // Apply the socket payload immediately. This avoids a visible delay (or
      // stale HTTP response) when a caregiver creates or edits a reminder.
      if (event.action === "deleted") {
        setReminders((current) =>
          current.filter((reminder) => reminder._id !== event.reminderId),
        );
      } else if (event.reminder) {
        setReminders((current) => {
          const exists = current.some(
            (reminder) => reminder._id === event.reminder._id,
          );
          const next = exists
            ? current.map((reminder) =>
                reminder._id === event.reminder._id
                  ? event.reminder
                  : reminder,
              )
            : [event.reminder, ...current];

          window.dispatchEvent(
            new CustomEvent("mindset-ner:reminders-refreshed", {
              detail: event,
            }),
          );
          return next;
        });
      }

      loadReminders();
    };
    const handleSocketConnect = () => loadReminders();

    socket.on("reminder:updated", handleReminderUpdate);
    socket.on("connect", handleSocketConnect);

    return () => {
      socket.off("reminder:updated", handleReminderUpdate);
      socket.off("connect", handleSocketConnect);
    };
  }, [patientId]);

  useEffect(() => {
    if (!activeReminder) {
      return;
    }

    const reminder = activeReminder;

    // Speak immediately.
    speakReminder(reminder);

    // Keep announcing every 12 seconds.
    speechTimerRef.current = setInterval(() => {
      if (!activeReminderRef.current || (android && document.hidden)) {
        return;
      }

      if (activeReminderRef.current._id !== reminder._id) {
        return;
      }

      speakReminder(reminder);
    }, 12000);

    return () => {
      if (speechTimerRef.current) {
        clearInterval(speechTimerRef.current);

        speechTimerRef.current = null;
      }

      stopReminderVoice();
    };
  }, [activeReminder]);
  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
      return;
    }

    if (Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch (error) {
        console.error("Notification permission failed:", error);
      }
    }
  };

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  if (!patientId) {
    return null;
  }

  return (
    <>
      {activeReminder && (
        <div className="patient-reminder-overlay">
          <div className="patient-reminder-card">
            <div className="patient-reminder-icon">
              {getReminderIcon(activeReminder.type)}
            </div>

            <p className="eyebrow">{t("reminder")}</p>

            <h2>{activeReminder.title}</h2>
            {activeReminder.type==="medicine" && <small>{pick(language,
              "This records the reminder only. It does not confirm medicine was taken.",
              "ఇది రిమైండర్ రికార్డు మాత్రమే. మందు తీసుకున్నట్లు నిర్ధారణ కాదు.",
              "यह केवल रिमाइंडर का रिकॉर्ड है। यह दवा लेने की पुष्टि नहीं है।")}</small>}
            {saveError && <p role="alert">Could not save. Please try again.</p>}
              <ReminderImage item={activeReminder} language={language}/>

            <p className="patient-reminder-type">
              {getReminderDisplayLabel(activeReminder.type)}
            </p>

            {activeReminder.description && (
              <p className="patient-reminder-description">
                {activeReminder.description}
              </p>
            )}

            <p className="patient-reminder-time">
              ⏰ {activeReminder.scheduledTime}
            </p>

            {activeReminder.hasVoice && <button type="button" className="start-button"
              style={{marginBottom:12}} onClick={() => speakReminder(activeReminder)}>
              🔊 {pick(language,"Play caregiver voice","సంరక్షకుడి గొంతు వినండి","देखभालकर्ता की आवाज़ सुनें")}
            </button>}
            <button
              className="start-button"
              onClick={async () => {
                const reminder = activeReminder;

                if (!reminder) {
                  return;
                }

                if (savingCompletion.current) return;
                savingCompletion.current = true;
                const reminderKey = shownReminderRef.current;
                try {
                  await completeReminder(reminder,activeDay.current,reminderKey);
                  completedRemindersRef.current.add(reminderKey);
                  window.dispatchEvent(new CustomEvent("mindcare:completion",{detail:{reminderKey}}));
                } catch {
                  setSaveError(true);
                  return;
                } finally {
                  savingCompletion.current = false;
                }
                if (android) nativePush.acknowledge({
                  owner:user.id||user._id,id:reminder._id,day:activeDay.current,time:reminder.scheduledTime
                }).catch(()=>{});

                // Stop the 5-minute timer.
                if (reminderTimerRef.current) {
                  clearTimeout(reminderTimerRef.current);

                  reminderTimerRef.current = null;
                }

                // Stop repeating voice.
                stopReminderVoice();

                // Clear active reminder.
                activeReminderRef.current = null;

                setActiveReminder(null);

              }}
            >
              ✓ {activeReminder.type==="medicine" ? pick(language,"Mark reminder complete","రిమైండర్ పూర్తయింది","रिमाइंडर पूरा दर्ज करें") : t("gotIt")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default PatientReminders;
