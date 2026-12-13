import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL } from "../api";
import { getUIText } from "../uiTranslations";

const BAR_COUNT = 42;
const silentBars = Array(BAR_COUNT).fill(0);

export function formatVoiceTime(milliseconds) {
  const seconds = Math.floor(Math.max(0, milliseconds) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function voicePeaks(samples) {
  if (!samples.length) return [];
  return Array.from({ length: BAR_COUNT }, (_, index) => {
    const start = Math.floor(index * samples.length / BAR_COUNT);
    const end = Math.max(start + 1, Math.floor((index + 1) * samples.length / BAR_COUNT));
    let peak = 0;
    for (let sample = start; sample < end; sample++) peak = Math.max(peak, Math.abs(samples[sample]));
    return Math.round(Math.min(1, peak) * 100) / 100;
  });
}

export function VoiceWaveform({ levels, progress = 0, live = false }) {
  const bars = live && levels?.length
    ? [...silentBars.slice(levels.length), ...levels]
    : levels?.length ? levels : silentBars;
  return <span className={`elder-waveform${live ? " is-live" : ""}`} aria-hidden="true">
    {bars.map((level, index) => <i key={index} className={index / bars.length < progress ? "played" : undefined} style={{ height: `${3 + level * 25}px` }} />)}
  </span>;
}

export default function VoiceMessagePlayer({ message, localBlob, language, onPlay, onError }) {
  const t = (key) => getUIText(language, key);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [duration, setDuration] = useState(message.durationMs || 0);
  const [position, setPosition] = useState(0);
  const [peaks, setPeaks] = useState(message.waveform);
  const root = useRef(null);
  const audio = useRef(null);
  const url = useRef(null);
  const request = useRef(null);
  const progress = duration ? Math.min(1, position / duration) : 0;

  const prepare = useCallback(() => {
    if (url.current) return Promise.resolve(audio.current);
    if (request.current) return request.current.promise;
    const controller = new AbortController();
    const player = audio.current;
    const promise = (async () => {
      let blob = localBlob;
      if (!blob) {
        const response = await fetch(`${API_URL}${message.audioUrl}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("mindset_ner_token")}` },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        blob = await response.blob();
      }
      if (controller.signal.aborted) return;
      url.current = URL.createObjectURL(blob);
      player.src = url.current;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext && (!message.waveform?.length || !message.durationMs)) {
        const context = new AudioContext();
        blob.arrayBuffer().then((data) => context.decodeAudioData(data)).then((buffer) => {
          if (controller.signal.aborted) return;
          setPeaks(voicePeaks(buffer.getChannelData(0)));
          setDuration(buffer.duration * 1000);
        }).catch(() => {}).finally(() => context.close().catch(() => {}));
      }
      return player;
    })().catch((error) => {
      if (request.current?.controller === controller) request.current = null;
      if (!controller.signal.aborted) throw error;
    });
    request.current = { controller, promise };
    return promise;
  }, [localBlob, message.audioUrl, message.durationMs, message.waveform]);

  useEffect(() => {
    const player = audio.current;
    return () => {
      request.current?.controller.abort();
      request.current = null;
      player.pause();
      if (url.current) URL.revokeObjectURL(url.current);
      url.current = null;
      player.removeAttribute("src");
    };
  }, []);

  useEffect(() => {
    if ((message.waveform?.length && message.durationMs) || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      prepare().catch(() => {});
    });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [message.durationMs, message.waveform, prepare]);

  const toggle = async () => {
    if (!audio.current.paused) { audio.current.pause(); return; }
    if (loading) return;
    setLoading(true);
    try {
      const player = await prepare();
      if (!player || audio.current !== player) return;
      onPlay(player);
      await player.play();
    } catch {
      if (audio.current) onError(t("unableToPlayVoiceMessage"));
    } finally {
      if (audio.current) setLoading(false);
    }
  };

  const seek = async (event) => {
    const next = Number(event.target.value);
    setPosition(next);
    try {
      const player = await prepare();
      if (player && audio.current === player) player.currentTime = next / 1000;
    } catch {
      if (audio.current) onError(t("unableToPlayVoiceMessage"));
    }
  };

  return <div className="elder-voice-player" ref={root}>
    <audio ref={audio} preload="none"
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onEnded={() => { setPlaying(false); setPosition(0); audio.current.currentTime = 0; }}
      onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime * 1000)}
      onLoadedMetadata={(event) => {
        if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration * 1000);
      }} />
    <button type="button" disabled={loading} onClick={toggle} aria-label={t(playing ? "pauseVoiceMessage" : "playVoiceMessage")}>
      <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
    </button>
    <div className="elder-voice-track" style={{ "--voice-progress": `${progress * 100}%` }}>
      <VoiceWaveform levels={peaks} progress={progress} />
      <i className="elder-voice-marker" aria-hidden="true" />
      <input type="range" min="0" max={duration || 1} step="any" value={Math.min(position, duration)} disabled={!duration}
        onChange={seek} aria-label={t("seekVoiceMessage")} aria-valuetext={`${formatVoiceTime(position)} / ${formatVoiceTime(duration)}`} />
    </div>
    <span className="elder-voice-time">{duration ? formatVoiceTime(playing || position ? position : duration) : "–:–"}</span>
  </div>;
}
