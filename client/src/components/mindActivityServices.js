import {offlineActivity,saveActivityResult,flushActivities,missing} from "../activityOffline";
import {patientScope} from "../offlineStore";
import { recordings as teluguPrompts } from "../recall/telugu";
import { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { API_URL } from "../api";
import teluguKeys from "./mindTeluguAudio.json";

const queueKey = "mindset_ner_offline_games";
const recordings = import.meta.glob("../assets/routine/te/*.mp3", { eager: true, import: "default" });
const mindRecordings = import.meta.glob("../assets/mind/te/*.mp3", { eager: true, import: "default" });
let stopCurrentAudio;
let flushing;

export const patientPath = (patientId, action) => `/api/mind-activities/${patientId}/${action}`;
export async function mindFetch(path, options = {}) {
  const token = localStorage.getItem("mindset_ner_token");
  const patient = patientScope()?.split(":")[1];
  if (patient && path===patientPath(patient,"recall/sessions") && options.method==="POST") {
    await saveActivityResult(patient,"recall",JSON.parse(options.body));
    return new Response(null,{status:201});
  }
  const readable = patient && (!options.method || options.method==="GET") && !path.includes("manage=");
  if (!navigator.onLine && patient) {
    if (readable) return offlineActivity(path);
    throw Error(missing);
  }
  const response = await fetch(`${API_URL}${path}`, {
    ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` },
  }).catch(error=>{
    if (readable && !options.signal?.aborted) return offlineActivity(path);
    throw error;
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message || `Request failed (${response.status})`);
  }
  return response;
}
const json = (method, value) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) });
export function updateMindSettings(patientId, settings) {
  return mindFetch(patientPath(patientId, "settings"), json("PUT", settings));
}
export function recordEngagement(patientId, mode, started) {
  const durationSeconds = Math.min(86400, Math.round((Date.now() - started) / 1000));
  if (durationSeconds > 0 && patientScope()) {
    saveActivityResult(patientId,"engagement",{mode,durationSeconds}).catch(()=>{
      window.dispatchEvent(new CustomEvent("patient-sync",{detail:"pending"}));
    });
    return;
  }
  if (durationSeconds > 0) mindFetch(patientPath(patientId, "engagement"), { ...json("POST", { mode, durationSeconds }), keepalive: true }).catch(() => {});
}
function queued(key = queueKey) {
  try {
    const records = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(records) ? records : [];
  } catch { return []; }
}
export async function saveMindSession(session) {
  if (patientScope()) {
    try { return await saveActivityResult(session.patientId,"game",session); }
    catch {
      localStorage.setItem(queueKey,JSON.stringify([...queued(),{...session,playedOffline:true,synced:false}]));
      return false;
    }
  }
  try {
    await mindFetch("/api/games/sessions", json("POST", session));
    return true;
  } catch {
    localStorage.setItem(queueKey, JSON.stringify([...queued(), { ...session, playedOffline: true, synced: false }]));
    return false;
  }
}
export function syncMindSessions(patientId) {
  if (!patientId || !navigator.onLine) return;
  flushActivities(patientId).catch(()=>window.dispatchEvent(new CustomEvent("patient-sync",{detail:"pending"})));
  if (flushing) return;
  flushing = (async () => {
    for (const key of [queueKey, "mindset_ner_offline_attention_games"]) {
      const synced = new Set();
      for (const item of queued(key).filter((session) => session.patientId === patientId)) {
        try {
          await mindFetch("/api/games/sessions", json("POST", { ...item, offlineId: undefined, playedOffline: true, synced: true }));
          synced.add(JSON.stringify(item));
        } catch { /* Leave this session queued. */ }
      }
      if (synced.size) localStorage.setItem(key, JSON.stringify(queued(key).filter((item) => !synced.has(JSON.stringify(item)))));
    }
  })().finally(() => { flushing = undefined; });
}

export function useMindResource(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [version, refresh] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    setError("");
    mindFetch(path, { signal: controller.signal }).then((response) => response.json()).then((value) => {
      if (!controller.signal.aborted) setData(value);
    }).catch((failure) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [path, version]);
  useEffect(()=>{
    // A first download may finish after the patient opened an empty screen.
    if (!path || (!error && data)) return;
    const retry = event => {
      if (event.detail===path) refresh(value=>value+1);
    };
    window.addEventListener("activity-cache-updated",retry);
    return ()=>window.removeEventListener("activity-cache-updated",retry);
  },[path,error,data]);
  return { data, error, reload: () => refresh((value) => value + 1) };
}

export function useMindAsset(path) {
  const [asset, setAsset] = useState(null);
  useEffect(() => {
    if (!path) return;
    const ctrl = new AbortController();
    let url;
    mindFetch(path, { signal: ctrl.signal }).then((response) => response.blob()).then((blob) => {
      if (ctrl.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setAsset({ path, url });
    }).catch(() => { if (!ctrl.signal.aborted) setAsset({ path, failed: true }); });
    return () => {
      ctrl.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);
  return asset?.path === path ? asset : null;
}

export function useMindAudio(language, recallPatient) {
  const cancellation = useRef(null);
  const sequence = useRef(0);
  const paused = useRef(false);
  const [playing, setPlaying] = useState(false);
  const afterSpeech = useRef(null);
  const finish = useCallback(id => {
    if (sequence.current !== id) return;
    setPlaying(false);
    const done = afterSpeech.current;
    afterSpeech.current = null;
    done?.();
  }, []);
  const [caption, setCaption] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const stop = useCallback(function stop() {
    afterSpeech.current = null;
    sequence.current += 1;
    cancellation.current?.();
    cancellation.current = null;
    if (stopCurrentAudio === stop) stopCurrentAudio = undefined;
    setPlaying(false);
  }, []);
  useEffect(() => () => { stop(); }, [stop]);
  const start = useCallback(() => {
    stopCurrentAudio?.();
    stop();
    stopCurrentAudio = stop;
    setUnavailable(false);
    return sequence.current;
  }, [stop]);
  const reportError = useCallback((id) => {
    if (id !== sequence.current) return;
    setUnavailable(true);
    finish(id);
  }, [finish]);

  // Retry blocked playback only while this exact request still owns the audio.
  const retryOnGesture = useCallback((id, retry) => {
    if (id !== sequence.current) return;
    const previous = cancellation.current;
    const events = ["pointerup", "keydown", "click"];
    const remove = () => events.forEach(type => window.removeEventListener(type, resume, true));
    function resume() {
      remove();
      if (id !== sequence.current) return;
      cancellation.current = previous;
      retry();
    }
    events.forEach(type => window.addEventListener(type, resume, true));
    cancellation.current = () => { remove(); previous?.(); };
  }, []);

  const playElement = useCallback((element, text = "", onEnded, onFailure) => {
    if (paused.current) return;
    const id = start();
    setCaption(text);
    const ended = () => {
      if (sequence.current !== id) return;
      setPlaying(false);
      onEnded?.(id);
    };
    const failed = () => {
      if (sequence.current !== id) return;
      if (onFailure) onFailure();
      else reportError(id);
    };
    element.addEventListener("error", failed, {once:true});
    element.addEventListener("ended", ended, { once: true });
    cancellation.current = () => {
      element.removeEventListener("error", failed);
      element.removeEventListener("ended", ended);
      element.pause();
    };
    const play = () => element.play().then(() => {
      if (sequence.current === id) setPlaying(true);
    }).catch(error => {
      if (error.name === "NotAllowedError") retryOnGesture(id, play);
      else failed();
    });
    play();
    return id;
  }, [reportError, retryOnGesture, start]);

  const speakWithDevice = useCallback(async (text, voiceLanguage, id) => {
    const fallback = async () => {
      if (sequence.current !== id) return;
      if (!recallPatient || !navigator.onLine) return reportError(id);
      const controller = new AbortController();
      cancellation.current = () => controller.abort();
      try {
        const response = await mindFetch(patientPath(recallPatient,"recall/speech"), {
          ...json("POST",{language:voiceLanguage,text}),signal:controller.signal
        });
        const blob = await response.blob();
        if (sequence.current !== id) return;
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        cancellation.current = () => { audio.pause(); URL.revokeObjectURL(url); };
        audio.onended = () => { URL.revokeObjectURL(url); finish(id); };
        audio.onerror = () => reportError(id);
        const play = () => audio.play().then(() => {
          if (sequence.current === id) setPlaying(true);
        }).catch(error => {
          if (error.name === "NotAllowedError") retryOnGesture(id, play);
          else reportError(id);
        });
        await play();
      } catch { reportError(id); }
    };
    if (Capacitor.isNativePlatform()) {
      cancellation.current = () => { TextToSpeech.stop().catch(() => {}); };
      try {
        await TextToSpeech.stop();
        if (recallPatient && !(await TextToSpeech.isLanguageSupported({ lang: voiceLanguage })).supported) return fallback();
        if (sequence.current !== id) return;
        setPlaying(true);
        const options = { text, lang: voiceLanguage, rate: 0.85, pitch: 1, volume: 1 };
        if (!navigator.onLine) {
          const {voices} = await TextToSpeech.getSupportedVoices();
          const local = voices.findIndex(v=>v.localService && v.lang.split(/[-_]/)[0]===voiceLanguage.split("-")[0]);
          if (local < 0) return fallback();
          options.voice = local;
          if (sequence.current!==id) return;
        }
        await TextToSpeech.speak(options);
        finish(id);
      } catch { return fallback(); }
      return;
    }
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return fallback();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceLanguage;
    utterance.rate = 0.85;
    const voices = window.speechSynthesis.getVoices().filter(v=>navigator.onLine || v.localService);
    const code = voiceLanguage.toLowerCase().split("-")[0];
    const voice = voices.find((entry) => entry.lang.toLowerCase().replace("_", "-") === voiceLanguage.toLowerCase())
      || voices.find((entry) => entry.lang.toLowerCase().replace("_", "-").split("-")[0] === code);
    if (!voice && (!navigator.onLine || recallPatient || (voices.length && code !== "en"))) return fallback();
    if (voice) utterance.voice = voice;
    utterance.onstart = () => { if (sequence.current === id) setPlaying(true); };
    utterance.onend = () => finish(id);
    const play = () => {
      try { window.speechSynthesis.speak(utterance); }
      catch (error) {
        if (error.name === "NotAllowedError") retryOnGesture(id, play);
        else fallback();
      }
    };
    utterance.onerror = event => {
      if (event.error === "not-allowed") retryOnGesture(id, play);
      else fallback();
    };
    cancellation.current = () => window.speechSynthesis.cancel();
    play();
  }, [finish, reportError, recallPatient, retryOnGesture]);

  const announce = useCallback((text, done) => {
    if (paused.current || !text) return;
    const prompt = language === "te-IN" && teluguPrompts.get(text.trim());
    if (prompt) {
      playElement(new Audio("/recall/te/" + prompt + ".mp3"), text, done, done);
      return;
    }
    const id = start();
    afterSpeech.current = done;
    speakWithDevice(text, language, id);
  }, [language, playElement, speakWithDevice, start]);

  const speak = useCallback((text, knownClip, suppliedUrl, personalSpeech) => {
    if (paused.current || (!text && !suppliedUrl)) return;
    if (language === "te-IN" && personalSpeech) {
      const lead = mindRecordings[`../assets/mind/te/${personalSpeech.lead}.mp3`];
      if (lead) {
        const audio = new Audio(lead);
        playElement(audio, text, (id) => {
          if (personalSpeech.url) {
            audio.src = personalSpeech.url;
            playElement(audio, text);
            return;
          }
          const voiceLanguage = /[\u0c00-\u0c7f]/.test(personalSpeech.name) ? "te-IN" : "en-IN";
          speakWithDevice(personalSpeech.name, voiceLanguage, id);
        });
        return;
      }
    }
    const prompt = recallPatient && language === "te-IN" && !suppliedUrl && teluguPrompts.get(text.trim());
    if (prompt) {
      const audio = new Audio("/recall/te/" + prompt + ".mp3");
      playElement(audio, text, undefined, () => {
        const id = start();
        speakWithDevice(text, language, id);
      });
      return;
    }
    const clip = suppliedUrl || (language === "te-IN" && (
      mindRecordings[`../assets/mind/te/${Object.hasOwn(teluguKeys, text) ? teluguKeys[text] : ""}.mp3`]
      || recordings[`../assets/routine/te/${knownClip}.mp3`]
    ));
    if (clip) {
      playElement(new Audio(clip), text);
      return;
    }
    const id = start();
    setCaption(text);
    speakWithDevice(text, language, id);
  }, [language, playElement, speakWithDevice, start, recallPatient]);

  const suspend = (value) => {
    paused.current = value;
    if (value) stop();
  };
  return { speak, announce, playElement, stop, suspend, caption, playing, unavailable };
}
