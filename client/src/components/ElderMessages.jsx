import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { API_URL } from "../api";
import { socket } from "../socket";
import { getUIText } from "../uiTranslations";
import { WorkspaceIcon } from "./WorkspaceShell";
import PatientAvatar from "./PatientAvatar";
import VoiceMessagePlayer, { formatVoiceTime, voicePeaks, VoiceWaveform } from "./VoiceMessagePlayer";
import "./ElderMessages.css";

const MicrophonePermission = registerPlugin("MicrophonePermission");
const NativeAudioRecorder = registerPlugin("NativeAudioRecorder");

const base64ToBlob = (base64, mimeType) => {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: mimeType });
};

export default function ElderMessages({ language = "en-IN", initialContactId, query = "", onQueryChange, onConnect, onCall }) {
  const t = (key) => getUIText(language, key);
  const token = localStorage.getItem("mindset_ner_token");
  const headers = { Authorization: `Bearer ${token}` };
  const [connections, setConnections] = useState([]);
  const [contactId, setContactId] = useState(initialContactId);
  const selected = connections.find((person) => person.id === contactId) || connections[0];
  const selectedId = selected?.id;
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  const [recording, setRecording] = useState(false);
  const [startingRecording, setStartingRecording] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [draft, setDraft] = useState(null);
  const recorder = useRef(null);
  const chunks = useRef([]);
  const recordingStream = useRef(null);
  const recordingStart = useRef(0);
  const recordingDuration = useRef(0);
  const recordingLevels = useRef([]);
  const activePlayer = useRef(null);
  const [liveLevels, setLiveLevels] = useState([]);
  const [elapsed, setElapsed] = useState(0);
  const nativeRecording = useRef(false);
  const thread = useRef(null);
  const profileDialog = useRef(null);
  const newChatDialog = useRef(null);
  const mounted = useRef(false);
  const messageRequest = useRef(0);
  const activeContact = useRef(selectedId);
  const [sending, setSending] = useState(false);

  const loadConnections = useCallback(async () => {
    const response = await fetch(`${API_URL}/api/elder-messages/connections`, { headers });
    const data = await response.json();
    if (response.ok) {
      setConnections(data.connections || []);
      setContactId((current) => data.connections?.some((person) => person.id === current) ? current : data.connections?.[0]?.id);
    } else setNotice(data.message);
  }, [token]);

  const loadMessages = useCallback(async (personId) => {
    const request = ++messageRequest.current;
    if (!personId) return;
    try {
      const response = await fetch(`${API_URL}/api/elder-messages/with/${personId}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (request !== messageRequest.current) return;
      if (response.ok) setMessages(data.messages || []);
      else setNotice(data.message);
    } catch (error) {
      if (request === messageRequest.current) setNotice(error.message);
    }
  }, [token]);

  const refreshConnections = useCallback(() => loadConnections().catch((error) => setNotice(error.message)), [loadConnections]);
  useEffect(() => { refreshConnections(); }, [refreshConnections]);
  useEffect(() => {
    activeContact.current = selectedId;
    setMessages([]);
    setText("");
    setNotice("");
    setDraft(null);
    loadMessages(selectedId);
    return () => { messageRequest.current += 1; };
  }, [selectedId, loadMessages]);
  useEffect(() => {
    const refresh = ({ fromPatientId }) => {
      refreshConnections();
      if (selectedId && String(fromPatientId) === String(selectedId)) loadMessages(selectedId);
    };
    const reconnect = () => {
      refreshConnections();
      if (selectedId) loadMessages(selectedId);
    };
    socket.on("elder-message:new", refresh);
    socket.on("connect", reconnect);
    socket.on("caregiverRequest:accepted", refreshConnections);
    window.addEventListener("focus", reconnect);
    return () => {
      socket.off("elder-message:new", refresh);
      socket.off("connect", reconnect);
      socket.off("caregiverRequest:accepted", refreshConnections);
      window.removeEventListener("focus", reconnect);
    };
  }, [selectedId, loadMessages, refreshConnections]);

  const releaseRecordingStream = useCallback(() => {
    recordingStream.current?.getTracks().forEach((track) => track.stop());
    recordingStream.current = null;
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      activePlayer.current?.pause();
      if (nativeRecording.current) NativeAudioRecorder.cancel().catch(() => {});
      if (recorder.current) {
        recorder.current.onstop = null;
        if (recorder.current.state === "recording") recorder.current.stop();
      }
      releaseRecordingStream();
    };
  }, [releaseRecordingStream]);

  useLayoutEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [messages, selectedId]);

  useEffect(() => {
    if (!recording) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    let context;
    let source;
    let analyser;
    let samples;
    let nativeMeter = nativeRecording.current;
    if (recordingStream.current && AudioContext) {
      try {
        context = new AudioContext();
        source = context.createMediaStreamSource(recordingStream.current);
        analyser = context.createAnalyser();
        analyser.fftSize = 1024;
        samples = new Float32Array(analyser.fftSize);
        source.connect(analyser);
        context.resume().catch(() => {});
      } catch { analyser = null; }
    }
    let stopped = false;
    let measuringNative = false;
    function addLevel(value) {
      if (stopped) return;
      const level = Math.min(1, Math.max(0, value));
      recordingLevels.current.push(level);
      setLiveLevels((previous) => [...previous.slice(-41), level]);
    }
    const timer = window.setInterval(() => {
      setElapsed(performance.now() - recordingStart.current);
      if (analyser) {
        analyser.getFloatTimeDomainData(samples);
        let squares = 0;
        for (const value of samples) squares += value * value;
        addLevel(Math.sqrt(squares / samples.length) * 5);
      } else if (nativeMeter && !measuringNative) {
        measuringNative = true;
        NativeAudioRecorder.getLevel().then(({ level }) => addLevel(level * 2))
          .catch(() => { nativeMeter = false; }).finally(() => { measuringNative = false; });
      }
    }, 75);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      source?.disconnect();
      context?.close().catch(() => {});
    };
  }, [recording]);

  const prepareDraft = (blob, fileName, recipientId) => {
    if (!mounted.current || activeContact.current !== recipientId) return;
    if (!blob.size) throw new Error(t("unableToSaveVoiceRecording"));
    setDraft({
      blob, fileName, recipientId,
      durationMs: recordingDuration.current,
      waveform: voicePeaks(recordingLevels.current),
    });
  };

  const sendDraft = async () => {
    if (!draft || sending || activeContact.current !== draft.recipientId) return;
    setSending(true);
    setNotice("");
    activePlayer.current?.pause();
    try {
      const form = new FormData();
      form.append("audio", draft.blob, draft.fileName);
      form.append("durationMs", String(draft.durationMs));
      form.append("waveform", JSON.stringify(draft.waveform));
      const response = await fetch(`${API_URL}/api/elder-messages/audio/${draft.recipientId}`, { method: "POST", headers, body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("unableToSendVoiceMessage"));
      if (mounted.current && activeContact.current === draft.recipientId) {
        setDraft(null);
        loadMessages(draft.recipientId);
        refreshConnections();
      }
    } catch (error) {
      if (mounted.current) setNotice(error.message || t("unableToSendVoiceMessage"));
    } finally {
      if (mounted.current) setSending(false);
    }
  };

  const sendText = async (event) => {
    event.preventDefault();
    if (!selected || !text.trim() || sending) return;
    setSending(true);
    try {
      const response = await fetch(`${API_URL}/api/elder-messages/text/${selected.id}`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const data = await response.json();
      if (activeContact.current !== selected.id) return;
      if (response.ok) { setText(""); loadMessages(selected.id); refreshConnections(); }
      else setNotice(data.message);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSending(false);
    }
  };

  const startRecording = async () => {
    try {
      setNotice("");
      if (!selectedId || draft || recording || startingRecording || finalizing) return;
      setStartingRecording(true);
      activePlayer.current?.pause();
      recordingLevels.current = [];
      setLiveLevels([]);
      setElapsed(0);
      releaseRecordingStream();
      window.dispatchEvent(new Event("mindset-ner:release-microphone"));
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      if (!mounted.current) return;
      if (Capacitor.isNativePlatform()) {
        const permission = await MicrophonePermission.request();
        if (permission.microphone !== "granted") throw new Error(t("allowMicrophoneInSettings"));
        if (!mounted.current) return;
        await NativeAudioRecorder.start();
        if (!mounted.current) { await NativeAudioRecorder.cancel(); return; }
        nativeRecording.current = true;
        recordingStart.current = performance.now();
        setRecording(true);
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error(t("recordingUnavailableInBrowser"));
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (!mounted.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      recordingStream.current = stream;
      const mediaRecorder = new MediaRecorder(stream);
      recorder.current = mediaRecorder;
      chunks.current = [];
      mediaRecorder.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
      mediaRecorder.onstop = () => {
        releaseRecordingStream();
        recorder.current = null;
        try { prepareDraft(new Blob(chunks.current, { type: mediaRecorder.mimeType || "audio/webm" }), "voice-message.webm", selectedId); }
        catch (error) { setNotice(error.message || t("unableToSaveVoiceRecording")); }
        finally { chunks.current = []; setFinalizing(false); }
      };
      mediaRecorder.start();
      recordingStart.current = performance.now();
      setRecording(true);
    } catch (error) {
      nativeRecording.current = false;
      releaseRecordingStream();
      setNotice(error?.message || t("unableToStartVoiceRecording"));
    } finally {
      if (mounted.current) setStartingRecording(false);
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    recordingDuration.current = Math.round(performance.now() - recordingStart.current);
    setRecording(false);
    setFinalizing(true);
    try {
      if (nativeRecording.current) {
        const result = await NativeAudioRecorder.stop();
        nativeRecording.current = false;
        prepareDraft(base64ToBlob(result.base64, result.mimeType), result.fileName || "voice-message.m4a", selectedId);
        setFinalizing(false);
      } else if (recorder.current?.state === "recording") recorder.current.stop();
      else setFinalizing(false);
    } catch (error) {
      nativeRecording.current = false;
      setFinalizing(false);
      setNotice(error?.message || t("unableToSaveVoiceRecording"));
    }
  };

  const startPlayback = (player) => {
    if (activePlayer.current !== player) activePlayer.current?.pause();
    activePlayer.current = player;
  };

  const visibleContacts = connections.filter((person) =>
    person.name.toLocaleLowerCase(language).includes(query.trim().toLocaleLowerCase(language))
  );
  const formatTime = (value) => new Date(value).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });
  const busy = recording || startingRecording || finalizing || sending || Boolean(draft);

  function renderThread() {
    return (
      <section className="elder-thread" aria-label={t("messages")}>
        {notice && <p className="message-notice" role="status">{notice}</p>}
        {selected ? <>
          <header className="elder-thread-header">
            <PatientAvatar className="elder-avatar" patientId={selected.id} name={selected.name} photoUpdatedAt={selected.profilePhotoUpdatedAt} />
            <div className="elder-thread-contact"><h2>{selected.name}</h2></div>
            <div className="elder-thread-actions">
              {onCall && <>
                <button type="button" className="workspace-outline" disabled={busy} onClick={() => onCall(selected, "video")}><WorkspaceIcon name="video" size={19} />{t("elderVideoCall")}</button>
                <button type="button" className="workspace-primary" disabled={busy} onClick={() => onCall(selected, "audio")}><WorkspaceIcon name="phone" size={19} />{t("elderAudioCall")}</button>
              </>}
              <button type="button" className="workspace-outline" aria-label={t("elderViewProfile")} title={t("elderViewProfile")} onClick={() => profileDialog.current.showModal()}><span aria-hidden="true">⋮</span></button>
            </div>
          </header>
          <dialog className="elder-profile-dialog" ref={profileDialog} aria-labelledby="elder-profile-name">
            <PatientAvatar className="elder-profile-photo" patientId={selected.id} name={selected.name} photoUpdatedAt={selected.profilePhotoUpdatedAt} />
            <h2 id="elder-profile-name">{selected.name}</h2>
            <form method="dialog"><button type="submit" className="workspace-outline">{t("close")}</button></form>
          </dialog>
          <div className="message-list" role="log" ref={thread}>
            {messages.length ? messages.map((message) => (
              <article className={`${message.mine ? "mine" : "theirs"}${message.type === "text" ? " text-message" : ""}`} key={message.id}>
                {message.type === "text" ? <p>{message.text}</p> : <VoiceMessagePlayer message={message} language={language} onPlay={startPlayback} onError={setNotice} />}
                <small>{new Date(message.createdAt).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" })}</small>
              </article>
            )) : <p className="empty-message">{t("startConversation")}</p>}
          </div>
          {draft ? <div className="elder-voice-draft" role="group" aria-label={t("voiceMessagePreview")}>
            <p className="elder-voice-draft-label">{t("voiceMessagePreview")}</p>
            <VoiceMessagePlayer message={draft} localBlob={draft.blob} language={language} onPlay={startPlayback} onError={setNotice} />
            <div className="elder-voice-draft-actions">
              <button type="button" className="workspace-outline" disabled={sending} onClick={() => { setDraft(null); setNotice(""); }}><WorkspaceIcon name="trash" size={18} />{t("discardVoiceDraft")}</button>
              <button type="button" className="workspace-primary" disabled={sending} onClick={sendDraft}><WorkspaceIcon name="send" size={18} />{t(sending ? "sendingVoiceMessage" : "send")}</button>
            </div>
          </div> : <form className="elder-compose" onSubmit={sendText}>
            {!recording && <input value={text} onChange={(event) => setText(event.target.value)} maxLength="1000" placeholder={t("writeMessage")} aria-label={t("writeMessage")} disabled={sending} />}
            <button type="button" disabled={startingRecording || finalizing || sending} className={recording ? "elder-record active" : "elder-record"}
              onClick={recording ? stopRecording : startRecording} aria-label={t(recording ? "stopToPreviewVoiceMessage" : finalizing ? "voiceMessagePreview" : "recordVoiceMessage")}
              title={t(recording ? "stopToPreviewVoiceMessage" : "recordVoiceMessage")}>
              {recording ? <span aria-hidden="true">&#9632;</span> : <><WorkspaceIcon name="microphone" /><span>{t("recordVoiceShort")}</span></>}
            </button>
            {recording ? <div className="elder-recording-meter">
              <VoiceWaveform levels={liveLevels} live />
              <span className="elder-voice-time" aria-label={t("voiceRecordingTime")}>{formatVoiceTime(elapsed)}</span>
            </div> : text.trim() && <button type="submit" disabled={busy} aria-label={t("send")} title={t("send")}><WorkspaceIcon name="send" /></button>}
          </form>}
        </> : <div className="elder-thread-empty"><WorkspaceIcon name="message" size={38} /><p>{t("selectMessageContact")}</p></div>}
      </section>
    );
  }

  return (
    <main className="elder-messages-page">
      <label className="elder-contact-search elder-page-search">
        <WorkspaceIcon name="search" size={19} />
        <input type="search" aria-label={t("searchConversations")} placeholder={t("searchConversations")} value={query} onChange={(event) => onQueryChange(event.target.value)} />
      </label>
      <header className="elder-messages-heading">
        <h1><WorkspaceIcon name="message" size={38} />{t("messages")}</h1>
        <p>{t("messagesIntro")}</p>
      </header>
      <div className="elder-messages-layout">
        <aside className="elder-contacts">
          <div className="elder-panel-heading">
            <h2>{t("conversations")} ({connections.length})</h2>
            <button className="workspace-primary" type="button" disabled={busy} onClick={() => newChatDialog.current.showModal()}><WorkspaceIcon name="plus" size={18} />{t("newChat")}</button>
          </div>
          {visibleContacts.length ? visibleContacts.map((person) => (
            <button key={person.id} className={selectedId === person.id ? "elder-contact selected" : "elder-contact"} type="button"
              aria-pressed={selectedId === person.id} disabled={busy} onClick={() => setContactId(person.id)}>
              <PatientAvatar className="elder-avatar" patientId={person.id} name={person.name} photoUpdatedAt={person.profilePhotoUpdatedAt} />
              <span className="elder-conversation-preview">
                <span className="elder-conversation-name">
                  <strong title={person.name}>{person.name}</strong>
                  {person.role === "caregiver" && <small><span aria-hidden="true"> · </span>{t("caregiver")}</small>}
                </span>
                {person.latest && <small>{person.latest.type === "audio" ? <><WorkspaceIcon name="microphone" size={14} /> {t("voiceMessageLabel")}{person.latest.durationMs ? ` (${formatVoiceTime(person.latest.durationMs)})` : ""}</> : person.latest.text}</small>}
              </span>
              {person.latest?.createdAt && <time dateTime={person.latest.createdAt}>{formatTime(person.latest.createdAt)}</time>}
            </button>
          )) : <p className="elder-panel-empty">{t(query ? "elderNoMatchingConnections" : "noConnections")}</p>}
        </aside>
        {renderThread()}
      </div>
      <dialog className="elder-profile-dialog elder-new-chat" ref={newChatDialog} aria-label={t("newChat")}>
        <h2>{t("newChat")}</h2>
        {connections.map((person) => <button key={person.id} type="button" className="workspace-outline" onClick={() => { setContactId(person.id); newChatDialog.current.close(); onQueryChange(""); }}>{person.name}</button>)}
        {onConnect && <button className="workspace-outline" type="button" onClick={() => { newChatDialog.current.close(); onConnect(); }}>{t("elderAddConnection")}</button>}
        <form method="dialog"><button type="submit" className="workspace-outline">{t("close")}</button></form>
      </dialog>
    </main>
  );
}
