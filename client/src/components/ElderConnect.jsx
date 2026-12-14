import { postAlert } from "../androidPush";
import { useLayoutEffect, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { API_URL } from "../api";
import { socket } from "../socket";
import { getUIText } from "../uiTranslations";
import PatientAvatar from "./PatientAvatar";
import { WorkspaceIcon } from "./WorkspaceShell";
import "./ElderConnect.css";

const copy = {
  "en-IN": { title:"Elder Connect", back:"Back", find:"Find an Elder", code:"Patient Code", search:"Search", send:"Send Connection Request", requests:"Connection Requests", connections:"My Elder Connections", accept:"Accept", reject:"Reject", noneRequests:"No connection requests", noneConnections:"No elder connections yet", connected:"Connected", call:"Audio Call", calling:"Calling…", incoming:"Incoming Call", acceptCall:"Accept Call", rejectCall:"Reject Call", mute:"Mute", unmute:"Unmute", end:"End Call", ended:"Call Ended", failed:"Unable to connect the call.", connecting:"Connecting…", inCall:"Connected", offline:"Audio calling requires an internet connection.", close:"Close", age:"Age", language:"Language", remove:"Remove" },
  "hi-IN": { title:"वरिष्ठ संपर्क", back:"वापस", find:"किसी वरिष्ठ को खोजें", code:"रोगी कोड", search:"खोजें", send:"कनेक्शन अनुरोध भेजें", requests:"कनेक्शन अनुरोध", connections:"मेरे वरिष्ठ संपर्क", accept:"स्वीकार करें", reject:"अस्वीकार करें", noneRequests:"कोई कनेक्शन अनुरोध नहीं", noneConnections:"अभी कोई वरिष्ठ संपर्क नहीं", connected:"जुड़े हुए", call:"ऑडियो कॉल", calling:"कॉल हो रही है…", incoming:"आने वाली कॉल", acceptCall:"कॉल स्वीकार करें", rejectCall:"कॉल अस्वीकार करें", mute:"म्यूट", unmute:"अनम्यूट", end:"कॉल समाप्त करें", ended:"कॉल समाप्त हुई", failed:"कॉल कनेक्ट नहीं हो सकी।", connecting:"कनेक्ट हो रहा है…", inCall:"कनेक्टेड", offline:"ऑडियो कॉल के लिए इंटरनेट चाहिए।", close:"बंद करें", age:"आयु", language:"भाषा", remove:"हटाएं" },
  "te-IN": { title:"వృద్ధుల అనుసంధానం", back:"వెనుకకు", find:"వృద్ధుడిని కనుగొనండి", code:"రోగి కోడ్", search:"వెతకండి", send:"కనెక్షన్ అభ్యర్థన పంపండి", requests:"కనెక్షన్ అభ్యర్థనలు", connections:"నా వృద్ధుల కనెక్షన్లు", accept:"అంగీకరించండి", reject:"తిరస్కరించండి", noneRequests:"కనెక్షన్ అభ్యర్థనలు లేవు", noneConnections:"ఇంకా వృద్ధుల కనెక్షన్లు లేవు", connected:"కనెక్ట్ అయ్యారు", call:"ఆడియో కాల్", calling:"కాలింగ్…", incoming:"వచ్చే కాల్", acceptCall:"కాల్ అంగీకరించండి", rejectCall:"కాల్ తిరస్కరించండి", mute:"మ్యూట్", unmute:"అన్‌మ్యూట్", end:"కాల్ ముగించండి", ended:"కాల్ ముగిసింది", failed:"కాల్ కనెక్ట్ కాలేదు.", connecting:"కనెక్ట్ అవుతోంది…", inCall:"కనెక్ట్ అయ్యారు", offline:"ఆడియో కాల్‌కు ఇంటర్నెట్ అవసరం.", close:"మూసివేయండి", age:"వయస్సు", language:"భాష", remove:"తొలగించండి" },
};

function CallTimer({ since }) {
  const [seconds,setSeconds] = useState(0);
  useEffect(()=>{
    const tick=()=>setSeconds(Math.max(0,Math.floor((Date.now()-since)/1000)));
    tick();
    const timer=window.setInterval(tick,500);
    document.addEventListener("visibilitychange",tick);
    return ()=>{
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange",tick);
    };
  },[since]);
  const parts=[Math.floor(seconds/60)%60,seconds%60];
  if(seconds>=3600) parts.unshift(Math.floor(seconds/3600));
  return <time role="timer" className="call-duration">{parts.map(v=>String(v).padStart(2,"0")).join(":")}</time>;
}

function CallSurface({ call, children }) {
  const surface=useRef(null);
  useLayoutEffect(()=>{
    const dialog=surface.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={surface} className="elder-call-overlay" data-phase={call.phase}
    data-mode={call.mode} aria-labelledby="elder-call-title" onCancel={event=>event.preventDefault()}>
    {children}
  </dialog>;
}

export default function ElderConnect({ visible, searchQuery, onSearchChange, onMessage, callControl, language = "en-IN" }) {
  const t = copy[language] || copy["en-IN"];
  const ui = (key, params) => getUIText(language, key, params);
  const token = localStorage.getItem("mindset_ner_token");
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
  const [code, setCode] = useState("");
  const [found, setFound] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [call, setCall] = useState(null); const [muted, setMuted] = useState(false);
  const [playbackBlocked, setPlaybackBlocked] = useState(false);
  const [activePanel, setActivePanel] = useState("connections");
  const [managed, setManaged] = useState(null);
  const [showConnectionForm, setShowConnectionForm] = useState(false);
  const manageDialog = useRef(null);
  const overviewRequest = useRef(0);
  const remoteVideo = useRef(null);
  const localVideo = useRef(null);
  const peer = useRef(null); const stream = useRef(null); const remoteAudio = useRef(null); const pendingIce = useRef([]); const callRef = useRef(null);
  const updateCall = useCallback((next) => {
    callRef.current = next;
    setCall(next);
  }, []);
  const load = useCallback(async () => {
    const requestId = ++overviewRequest.current;
    try {
      const response = await fetch(`${API_URL}/api/elder-connections/overview`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || getUIText(language, "elderLoadConnectionsFailed"));
      if (requestId !== overviewRequest.current) return;
      setOverview(data);
      setLoadError("");
    } catch (error) {
      if (requestId === overviewRequest.current) setLoadError(error.message || getUIText(language, "elderLoadConnectionsFailed"));
    }
  }, [token, language]);
  useEffect(() => {
    if (!visible) return;
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [visible, load]);
  const ensureSocket = useCallback(() => new Promise((resolve, reject) => {
    if (socket.connected) return resolve();
    socket.auth = { token: localStorage.getItem("mindset_ner_token") };
    const timeout = window.setTimeout(() => {
      socket.off("connect", connected);
      socket.off("connect_error", failed);
      reject(new Error("Call service is unavailable."));
    }, 8000);
    const connected = () => { window.clearTimeout(timeout); socket.off("connect_error", failed); resolve(); };
    const failed = () => { window.clearTimeout(timeout); socket.off("connect", connected); reject(new Error("Call service is unavailable.")); };
    socket.once("connect", connected);
    socket.once("connect_error", failed);
    socket.connect();
  }), []);
  const emit = useCallback(async (event, payload) => {
    try {
      await ensureSocket();
      return await new Promise((resolve) => socket.timeout(8000).emit(event, payload, (error, response) => {
        resolve(error ? { ok: false, message: "Call service did not respond. Please try again." } : response);
      }));
    } catch (error) {
      return { ok: false, message: error.message || "Call service is unavailable." };
    }
  }, [ensureSocket]);
  const cleanup = useCallback((message) => {
    const pc = peer.current;
    peer.current = null;
    pc?.close();
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    pendingIce.current = [];
    if (remoteAudio.current) remoteAudio.current.srcObject = null;
    if (remoteVideo.current) remoteVideo.current.srcObject = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    setMuted(false);
    setPlaybackBlocked(false);
    updateCall(message ? { phase: "ended", message } : null);
  }, [updateCall]);
  const playRemoteAudio = useCallback(async () => {
    const pc = peer.current;
    try {
      const media = callRef.current?.mode === "video" ? remoteVideo.current : remoteAudio.current;
      await media?.play();
      if (peer.current === pc) setPlaybackBlocked(false);
    } catch {
      if (peer.current === pc) setPlaybackBlocked(true);
    }
  }, []);
  const makePeer = useCallback(async (activeCall) => {
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
      throw new Error("Calls require a supported browser on HTTPS or localhost.");
    }
    let local;
    try {
      local = await navigator.mediaDevices.getUserMedia({ audio: true, video: activeCall.mode === "video" });
    } catch (error) {
      if (activeCall.mode === "video") throw new Error("Could not open the camera and microphone. Check your browser permissions and try again.");
      if (error.name === "NotAllowedError") throw new Error("Allow microphone access in your browser to start an audio call.");
      throw new Error("Could not open the microphone. Check that a microphone is available.");
    }
    if (callRef.current !== activeCall) {
      local.getTracks().forEach((track) => track.stop());
      return null;
    }
    stream.current = local;
    if (activeCall.mode === "video" && localVideo.current) localVideo.current.srcObject = local;
    const { targetPatientId } = activeCall;
    const iceServers = [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
    ];
    if (import.meta.env.VITE_TURN_URL) {
      iceServers.push({
        urls: import.meta.env.VITE_TURN_URL,
        username: import.meta.env.VITE_TURN_USERNAME,
        credential: import.meta.env.VITE_TURN_CREDENTIAL,
      });
    }
    const pc = new RTCPeerConnection({ iceServers });
    peer.current = pc;
    local.getTracks().forEach((track) => pc.addTrack(track, local));
    pc.onicecandidate = ({ candidate }) => {
      if (candidate && peer.current === pc) emit("elder-call-ice-candidate", { targetPatientId, candidate });
    };
    pc.ontrack = ({ streams, track }) => {
      const media = activeCall.mode === "video" ? remoteVideo.current : remoteAudio.current;
      if (peer.current !== pc || !media) return;
      if (streams[0]) media.srcObject = streams[0];
      else {
        media.srcObject ||= new MediaStream();
        media.srcObject.addTrack(track);
      }
      playRemoteAudio();
    };
    pc.onconnectionstatechange = () => {
      if (peer.current !== pc) return;
      if (pc.connectionState === "connected") updateCall({ ...callRef.current, phase: "connected", connectedAt:callRef.current.connectedAt ?? Date.now() });
      if (pc.connectionState === "failed") cleanup(t.failed);
    };
    return pc;
  }, [cleanup, emit, playRemoteAudio, t.failed, updateCall]);
  useEffect(() => {
    const isCurrentCaller = (data) => Boolean(data.caller?.patientId && data.caller.patientId === callRef.current?.targetPatientId);
    const incoming = (data) => {
      if (!data.caller?.patientId || (callRef.current && callRef.current.phase !== "ended")) return;
      updateCall({ phase: "incoming", inviteId:data.inviteId, expires:data.expires, targetPatientId: data.caller.patientId, name: data.caller.name || "Elder", mode: data.mode === "video" ? "video" : "audio" });
    };
    const send = async (pc, event, payload) => {
      if (peer.current !== pc) return;
      const result = await emit(event, { targetPatientId: callRef.current.targetPatientId, ...payload });
      if (peer.current === pc && !result?.ok) cleanup(result?.message || t.failed);
    };
    const setRemoteDescription = async (pc, description) => {
      await pc.setRemoteDescription(description);
      if (peer.current !== pc) return;
      const candidates = pendingIce.current;
      pendingIce.current = [];
      for (const candidate of candidates) await pc.addIceCandidate(candidate);
    };
    const accepted = async (data) => {
      const pc = peer.current;
      if (!pc || !isCurrentCaller(data) || callRef.current.phase !== "calling") return;
      updateCall({ ...callRef.current, phase: "connecting" });
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await send(pc, "elder-call-offer", { offer });
      } catch {
        if (peer.current === pc) cleanup(t.failed);
      }
    };
    const offer = async (data) => {
      const pc = peer.current;
      if (!pc || !isCurrentCaller(data) || !data.offer || callRef.current.phase !== "connecting") return;
      try {
        await setRemoteDescription(pc, data.offer);
        if (peer.current !== pc) return;
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await send(pc, "elder-call-answer", { answer });
      } catch {
        if (peer.current === pc) cleanup(t.failed);
      }
    };
    const answer = async (data) => {
      const pc = peer.current;
      if (!pc || !isCurrentCaller(data) || !data.answer || pc.signalingState !== "have-local-offer") return;
      try {
        await setRemoteDescription(pc, data.answer);
      } catch {
        if (peer.current === pc) cleanup(t.failed);
      }
    };
    const ice = async (data) => {
      if (!isCurrentCaller(data) || !data.candidate) return;
      const pc = peer.current;
      try {
        if (pc?.remoteDescription) await pc.addIceCandidate(data.candidate);
        else pendingIce.current.push(data.candidate);
      } catch (error) {
        if (peer.current === pc) console.warn("Could not add audio call ICE candidate:", error);
      }
    };
    const ended = (data) => { if (isCurrentCaller(data)) cleanup(t.ended); };
    const refresh = () => load();
    const handlers = {
      "elder-call-request": incoming, "elder-call-accepted": accepted,
      "elder-call-rejected": ended, "elder-call-offer": offer,
      "elder-call-answer": answer, "elder-call-ice-candidate": ice,
      "elder-call-ended": ended, "elder-connection-request": refresh,
      "elder-connection-accepted": refresh, "elder-connection-rejected": refresh,
    };
    for (const [event, handler] of Object.entries(handlers)) socket.on(event, handler);
    return () => {
      for (const [event, handler] of Object.entries(handlers)) socket.off(event, handler);
      cleanup();
    };
  }, [cleanup, emit, load, t.ended, t.failed, updateCall]);
  const request = async () => {
    const response = await fetch(`${API_URL}/api/elder-connections/request`, { method: "POST", headers, body: JSON.stringify({ patientCode: found.patientCode }) });
    const data = await response.json();
    setNotice(data.message);
    if (response.ok) {
      setFound(null);
      setCode("");
      setShowConnectionForm(false);
      setActivePanel("sent");
      await load();
    }
  };
  const search = async () => {
    const response = await fetch(`${API_URL}/api/elder-connections/search/${encodeURIComponent(code.trim())}`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json();
    setFound(response.ok ? { ...data.patient, status: data.connectionStatus } : null);
    if (!response.ok) setNotice(data.message);
  };
  const decide = async (id, action) => {
    const response = await fetch(`${API_URL}/api/elder-connections/${id}/${action}`, { method: "PUT", headers });
    const data = await response.json();
    setNotice(data.message);
    if (response.ok) await load();
  };
  const prepareCall = async (next, event, phase) => {
    updateCall(next);
    try {
      const pc = await makePeer(next);
      if (!pc || peer.current !== pc) return;
      updateCall({ ...next, phase });
      const result = await emit(event, { targetPatientId: next.targetPatientId, mode: next.mode, inviteId:next.inviteId });
      if (peer.current === pc && !result?.ok) cleanup(result?.message || t.failed);
    } catch (error) {
      if (callRef.current !== next) return;
      cleanup(error.message || t.failed);
      if (event === "elder-call-accepted") emit("elder-call-rejected", { targetPatientId: next.targetPatientId });
    }
  };
  const start = (person, mode = "audio") => {
    if (callRef.current && callRef.current.phase !== "ended") return;
    if (!navigator.onLine) return cleanup(t.offline);
    const next = { phase: "preparing", targetPatientId: String(person.id || person._id), name: person.name, mode };
    return prepareCall(next, "elder-call-request", "calling");
  };
  useEffect(()=>{
    if(call?.phase!=="incoming" || !call.inviteId) return;
    postAlert({kind:"call",id:call.inviteId,mode:call.mode,expires:call.expires});
    return ()=>postAlert({kind:"cancel",id:call.inviteId});
  },[call?.phase,call?.inviteId]);
  async function resume({id,choice}) {
    const {invite}=await emit("elder-call-resume",{inviteId:id}) || {};
    const active=callRef.current;
    if(active && active.phase!=="ended" && (active.phase!=="incoming" || active.inviteId!==id)) return;
    if(!invite) return cleanup(t.ended);
    const targetPatientId=invite.caller.patientId;
    if(choice==="decline"){
      emit("elder-call-rejected",{targetPatientId,inviteId:id});
      cleanup();
      return;
    }
    updateCall({phase:"incoming",inviteId:id,expires:invite.expires,targetPatientId,name:invite.caller.name,mode:invite.mode});
    if(choice==="answer") acceptCall();
  }
  useImperativeHandle(callControl, () => ({ start,resume }));
  const acceptCall = () => {
    if (callRef.current?.phase !== "incoming") return;
    return prepareCall({ ...callRef.current, phase: "preparing" }, "elder-call-accepted", "connecting");
  };
  const end = () => {
    const targetPatientId = callRef.current?.targetPatientId;
    cleanup(t.ended);
    if (targetPatientId) emit("elder-call-ended", { targetPatientId });
  };
  useEffect(() => {
    if (!["calling", "connecting", "incoming"].includes(call?.phase)) return;
    const timeout = window.setTimeout(() => {
      if (callRef.current !== call) return;
      cleanup(call.phase === "calling" ? "No answer." : t.failed);
      emit("elder-call-ended", { targetPatientId: call.targetPatientId });
    }, 30000);
    return () => window.clearTimeout(timeout);
  }, [call, cleanup, emit, t.failed]);
  useEffect(() => {
    if (call?.mode === "video" && localVideo.current && localVideo.current.srcObject !== stream.current) {
      localVideo.current.srcObject = stream.current;
    }
  }, [call]);
  const toggleMute = () => { stream.current?.getAudioTracks().forEach((track) => { track.enabled = muted; }); setMuted((v) => !v); };
  const runAction = async (action) => {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try { await action(); }
    catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  };

  const patient = overview?.patient;
  const panels = [
    { id: "connections", icon: "people", title: ui("elderMyConnections"), rows: overview?.connections || [], empty: t.noneConnections },
    { id: "requests", icon: "bell", title: t.requests, rows: overview?.requests || [], empty: t.noneRequests },
    { id: "sent", icon: "send", title: ui("elderSentRequests"), rows: overview?.sent || [], empty: ui("elderNoSentRequests") },
  ];
  const counts = [
    ["total", "people", "elderTotalConnections"],
    ["accepted", "check", "elderAccepted"],
    ["pending", "clock", "pending"],
    ["rejected", "cross", "elderRejected"],
  ];
  const numberFormat = new Intl.NumberFormat(language);
  const dateFormat = new Intl.DateTimeFormat(language, { dateStyle: "medium" });
  const query = (searchQuery || "").trim().toLocaleLowerCase(language);
  const visiblePanels = activePanel === "connections"
    ? [panels[1], panels[0]].filter((panel) => panel.id !== "requests" || panel.rows.length > 0)
    : panels.filter((panel) => panel.id === activePanel);
  const statusText = (status) => ui({ accepted: "elderAccepted", pending: "pending", rejected: "elderRejected" }[status]);
  const openManage = (person) => {
    setManaged(person);
    manageDialog.current.showModal();
  };
  const startManagedCall = (mode) => {
    manageDialog.current.close();
    start(managed, mode);
  };

  return (
    <>
      <audio ref={remoteAudio} autoPlay />
      {visible && (
        <main className="elder-connect-dashboard">
          <label className="elder-contact-search elder-page-search">
            <WorkspaceIcon name="search" size={19} />
            <input type="search" aria-label={ui("elderSearchConnections")} placeholder={ui("elderSearchConnections")} value={searchQuery || ""} onChange={(event) => onSearchChange(event.target.value)} />
          </label>
          <header className="elder-management-heading">
            <WorkspaceIcon name="people" size={34} />
            <div><h1>{t.title}</h1><p>{ui("elderManagementIntro")}</p></div>
            <button type="button" className="workspace-outline" aria-expanded={showConnectionForm} onClick={() => setShowConnectionForm(!showConnectionForm)}>
              <WorkspaceIcon name={showConnectionForm ? "cross" : "plus"} size={18} />{showConnectionForm ? t.close : ui("elderAddConnection")}
            </button>
          </header>

          {loadError && <p className="elder-notice" role="alert">{loadError}</p>}
          {notice && <p className="elder-notice" role="status">{notice}</p>}
          {showConnectionForm && <section className="elder-connection-tools">
            <h2>{t.find}</h2>
            <form className="elder-search" onSubmit={(event) => { event.preventDefault(); runAction(search); }}>
              <input autoFocus value={code} onChange={(event) => { setCode(event.target.value); setFound(null); }} placeholder={t.code} aria-label={t.code} required />
              <button type="submit" className="workspace-primary" disabled={busy || !code.trim()}>{t.search}</button>
            </form>
            {found && <div className="elder-person">
              <strong>{found.name}</strong>
              <span>{t.code}: {found.patientCode}</span>
              {found.status === "accepted" || found.status === "pending" ? <span>{statusText(found.status)}</span> :
                <button className="workspace-primary" type="button" disabled={busy} onClick={() => runAction(request)}>{t.send}</button>}
            </div>}
          </section>}

          {!overview && !loadError && <p role="status">{ui("loading")}</p>}
          {patient && <section className="elder-management-summary" aria-label={ui("elderConnectionSummary")}>
            <div className="elder-management-identity">
              <PatientAvatar className="elder-summary-avatar" patientId={patient.id} name={patient.name} photoUpdatedAt={patient.profilePhotoUpdatedAt} />
              <div>
                <span>{ui("elderYourProfile")}</span>
                <h2>{patient.name}</h2>
                <p>{patient.age != null && <span>{t.age}: {patient.age} {ui("yearsOld")}</span>}{patient.language && <span>{t.language}: {patient.language}</span>}</p>
              </div>
            </div>
            <dl className="elder-connection-counts">
              {counts.map(([id, icon, label]) => <div className={id} key={id}>
                <dt><WorkspaceIcon name={icon} size={21} /><span>{ui(label)}</span></dt>
                <dd>{numberFormat.format(overview.counts[id])}</dd>
              </div>)}
            </dl>
          </section>}

          {overview && <>
            <nav className="elder-management-nav" aria-label={ui("elderConnectionSummary")}>
              {panels.map((panel) => <button key={panel.id} type="button" aria-pressed={activePanel === panel.id} onClick={() => setActivePanel(panel.id)}>
                <WorkspaceIcon name={panel.icon} size={21} />{panel.title} ({numberFormat.format(panel.rows.length)})
              </button>)}
            </nav>
            {visiblePanels.map((panel) => {
              const rows = panel.rows.filter(({ patient: person }) => person.name.toLocaleLowerCase(language).includes(query) || person.patientCode?.toLocaleLowerCase(language).includes(query));
              return <section className="elder-management-panel" key={panel.id} aria-labelledby={"elder-panel-" + panel.id}>
                <header>
                  <span className="elder-management-icon"><WorkspaceIcon name={panel.icon} size={24} /></span>
                  <h2 id={"elder-panel-" + panel.id}>{panel.title} ({numberFormat.format(panel.rows.length)})</h2>
                </header>
                {rows.length === 0 ? <p className="elder-panel-empty">{query ? ui("elderNoMatchingConnections") : panel.empty}</p> :
                  <ul className="elder-management-rows">{rows.map((row) => {
                    const date = panel.id === "connections" ? row.acceptedAt : row.requestedAt;
                    return <li key={row.id}>
                      <div className="elder-management-person">
                        <PatientAvatar className="elder-avatar" name={row.patient.name} patientId={row.patient.id} photoUpdatedAt={panel.id === "connections" ? row.patient.profilePhotoUpdatedAt : undefined} />
                        <strong>{row.patient.name}</strong>
                      </div>
                      {date && <span className="elder-management-date"><WorkspaceIcon name="calendar" size={17} />{dateFormat.format(new Date(date))}</span>}
                      {panel.id !== "requests" && <span className={"elder-management-status " + row.status}>{statusText(row.status)}</span>}
                      {panel.id !== "sent" && <div className="elder-management-actions">
                        {panel.id === "requests" ? <>
                          <button type="button" className="workspace-primary" disabled={busy} onClick={() => runAction(() => decide(row.id, "accept"))}><WorkspaceIcon name="check" size={17} />{t.accept}</button>
                          <button type="button" className="workspace-outline elder-reject-connection" disabled={busy} onClick={() => runAction(() => decide(row.id, "reject"))}><WorkspaceIcon name="cross" size={17} />{t.reject}</button>
                        </> : <button type="button" className="workspace-outline" onClick={() => openManage(row.patient)}>{ui("manage")}</button>}
                      </div>}
                    </li>;
                  })}</ul>}
              </section>;
            })}
          </>}

          <dialog className="elder-profile-dialog elder-management-dialog" ref={manageDialog} aria-labelledby="elder-manage-name">
            {managed && <>
              <PatientAvatar className="elder-profile-photo" name={managed.name} patientId={managed.id} photoUpdatedAt={managed.profilePhotoUpdatedAt} />
              <h2 id="elder-manage-name">{managed.name}</h2>
              <div className="elder-managed-actions">
                <button type="button" className="workspace-primary" onClick={() => { manageDialog.current.close(); onMessage(managed.id); }}><WorkspaceIcon name="message" size={18} />{ui("messages")}</button>
                <button type="button" className="workspace-outline" onClick={() => startManagedCall("video")}><WorkspaceIcon name="video" size={18} />{ui("elderVideoCall")}</button>
                <button type="button" className="workspace-outline" onClick={() => startManagedCall("audio")}><WorkspaceIcon name="phone" size={18} />{ui("elderAudioCall")}</button>
              </div>
              <form method="dialog"><button type="submit" className="workspace-outline">{t.close}</button></form>
            </>}
          </dialog>
        </main>
      )}
      {call && (
        <CallSurface call={call}>
          <div className="elder-call-dialog">
            {call.phase!=="ended" && <span className="call-portrait" aria-hidden="true">
              {call.name?.trim()?.[0]?.toUpperCase() || <WorkspaceIcon name="person" size={60}/>}
            </span>}
            <h2 id="elder-call-title">{call.phase === "incoming" ? t.incoming : call.phase === "calling" ? t.calling : ["preparing", "connecting"].includes(call.phase) ? t.connecting : call.phase === "connected" ? t.inCall : call.message || t.ended}</h2>
            {call.phase !== "ended" && <p>{call.name} · {ui(call.mode === "video" ? "elderVideoCall" : "elderAudioCall")}</p>}
            {call.phase==="connected" && <CallTimer since={call.connectedAt}/>}
            {call.mode === "video" && <div className="elder-video-stage" hidden={call.phase === "incoming"}>
              <video className="elder-remote-video" ref={remoteVideo} autoPlay playsInline />
              <video className="elder-local-video" ref={localVideo} autoPlay playsInline muted />
            </div>}
            {call.phase === "incoming" && <div>
              <button className="workspace-primary" onClick={acceptCall}><WorkspaceIcon name={call.mode==="video"?"video":"phone"}/>{t.acceptCall}</button>
              <button className="workspace-outline elder-end" onClick={() => {
                emit("elder-call-rejected", { targetPatientId: call.targetPatientId });
                cleanup(t.ended);
              }}><WorkspaceIcon name="phone"/>{t.rejectCall}</button>
            </div>}
            {["preparing", "calling", "connecting", "connected"].includes(call.phase) && <div>
              {playbackBlocked && <button className="workspace-outline" onClick={playRemoteAudio}>Play call media</button>}
              {call.phase === "connected" && <button className="workspace-outline" onClick={toggleMute}>{muted ? t.unmute : t.mute}</button>}
              <button className="workspace-primary elder-end" onClick={end}><WorkspaceIcon name="phone" size={19} />{t.end}</button>
            </div>}
            {call.phase === "ended" && <button className="workspace-outline" onClick={() => cleanup()}>{t.close}</button>}
          </div>
        </CallSurface>
      )}
    </>
  );
}
