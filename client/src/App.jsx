import {refreshActivities} from "./activityOffline";
import OfflineStatus from "./components/OfflineStatus";
import { android, watchPush, logoutPush } from "./androidPush";
import VoiceNotes from "./components/VoiceNotes";
import { lazy, Suspense, useState, useRef, useEffect } from "react";
import { API_URL } from "./api";
import socket from "./socket";
import CaregiverConnectPatient from "./components/CaregiverConnectPatient";
import PatientReminderList from "./components/PatientReminderList";
import ReminderManager from "./components/ReminderManager";
import PatientReminders from "./components/PatientReminders";
import PatientProfile from "./components/PatientProfile";
import CaregiverProfile from "./components/CaregiverProfile";
import { MindActivitiesDashboard } from "./components/MindActivityUI";
import { syncMindSessions } from "./components/mindActivityServices";
import ElderConnect from "./components/ElderConnect";
import ElderMessages from "./components/ElderMessages";
import Login from "./components/Login";
import DashboardLanguageSelector from "./components/DashboardLanguageSelector";
import "./App.css";
import CaregiverRequests from "./components/CaregiverRequests";
import PatientGuide from "./safety/PatientGuide";
import { pick, words } from "./safety/words";
import WorkspaceShell, { WorkspaceIcon } from "./components/WorkspaceShell";
import "./Workspace.css";
import "./CaregiverTypography.css";
import { sendWanderingNotification, sendSafetyNotice } from "./emergencyNotifications";
import { getUIText, normalizeUILanguage } from "./uiTranslations";

import Recall from "./recall/Recall";
const SelfCare = lazy(() => import("./components/SelfCare"));
const CaregiverDashboard = lazy(() => import("./components/CaregiverDashboard"));
const DailyRoutineRecall = lazy(() => import("./components/DailyRoutineRecall"));
import MindPictureActivity from "./components/MindPictureActivities";
const MemoryGame = lazy(() => import("./components/MemoryGame"));
import MindMediaActivity from "./components/MindMediaActivities";
import FamilyFamiliarityTraining from "./components/FamilyFamiliarityTraining";

function App() {
  const [autoVoice, setAutoVoice] = useState(() => localStorage.getItem("mindcare.autoVoice") !== "off");
  const changeAutoVoice = enabled => {
    setAutoVoice(enabled);
    localStorage.setItem("mindcare.autoVoice", enabled ? "on" : "off");
  };
  const [voiceBusy, setVoiceBusy] = useState(false);
  const homeAction=useRef(null);
  const emergencyNotificationTimesRef = useRef(new Map());
  const socketUserIdRef = useRef(null);
  const elderCallControl = useRef(null);
  const [language, setLanguage] = useState(() => normalizeUILanguage(localStorage.getItem("mindset_ner_language")));
  const changeLanguage = (value) => { setLanguage(value); localStorage.setItem("mindset_ner_language", value); };
  const [patientCodeCopyStatus, setPatientCodeCopyStatus] = useState("");
  const uiT = key => getUIText(language,key);
  const [safetyMessage,setSafetyMessage]=useState("");
  const stopAllScreens = () => {
    setMindActivity(null);
    setGridOpen(false);
    setCaregiverSection("progress");
    setShowReminders(false);
    setShowProfile(false);
    setShowConnectPatient(false);
    setShowPatientReminders(false);
    setShowVoiceNotes(false);
    setShowElderConnect(false);
    setShowElderMessages(false);
  };

  const [gridOpen, setGridOpen] = useState(false);
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width:1024px)").matches);
  useEffect(() => {
    const query = window.matchMedia("(max-width:1024px)");
    const update = () => setMobile(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const [mindActivity, setMindActivity] = useState(null);
  const [pickerSlot, setPickerSlot] = useState(null);
  const [caregiverSection, setCaregiverSection] = useState("progress");
  const [showReminders, setShowReminders] = useState(false);
  const [showConnectPatient, setShowConnectPatient] = useState(false);
  const [showVoiceNotes, setShowVoiceNotes] = useState(false);
  const [showPatientReminders, setShowPatientReminders] = useState(false);
  const [showElderConnect, setShowElderConnect] = useState(false);
  const [elderSearch, setElderSearch] = useState("");
  const [showElderMessages, setShowElderMessages] = useState(false);
  const [messageContactId, setMessageContactId] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [emergencyContact, setEmergencyContact] = useState(null);

  const [sessionExpired, setSessionExpired] = useState(false);
  const [user, setUser] = useState(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem("mindset_ner_user"));
      if (savedUser && (!localStorage.getItem("mindset_ner_token") || !["patient", "caregiver"].includes(savedUser.role))) {
        localStorage.removeItem("mindset_ner_user");
        localStorage.removeItem("mindset_ner_token");
        return null;
      }
      return savedUser;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    const currentUserId = user?._id || user?.id;
    if (!currentUserId) return undefined;

    const handleConnect = () => {
      console.log("MindCare Socket connected:", socket.id);
    };

    const handleDisconnect = () => {
      console.log("MindCare Socket disconnected");
    };

    // Keep an established connection when non-auth user details change (for
    // example, when a patient's code is loaded after sign-in). Previously the
    // effect cleanup disconnected the socket whenever the whole user object
    // changed, which produced unnecessary disconnect/reconnect cycles.
    const accountChanged =
      socket.connected &&
      socketUserIdRef.current &&
      socketUserIdRef.current !== currentUserId;

    if (accountChanged) {
      socket.disconnect();
    }

    socket.auth = {
      token: localStorage.getItem("mindset_ner_token"),
    };
    socketUserIdRef.current = currentUserId;

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
    };
  }, [user?._id, user?.id]);
  useEffect(() => {
    if (user?.role !== "caregiver") {
      return undefined;
    }

    const onSafety=({notices=[],eventId,journeyId})=>{
      const text=notices.filter(k=>!["settings","recalculating"].includes(k)).map(key=>key==="assist"?words(language)("requestReceived"):words(language)(key)).join(" · ");
      if(!text)return;
      setSafetyMessage(text);
      if (!android) sendSafetyNotice({language,id:eventId||journeyId||"safety",text}).catch(()=>{});
    };
    socket.on("safety:changed",onSafety);
    const handleWanderingAlert = ({ alert }) => {
      if (!alert) return;
      if (alert.status === "resolved") return;
      const now = Date.now();
      const lastNotificationAt = emergencyNotificationTimesRef.current.get(alert._id) || 0;
      // Initial alert and one reminder every five minutes while the patient
      // remains outside the safe zone. This prevents GPS updates from causing
      // a notification every 15 seconds.
      if (now - lastNotificationAt < 5 * 60 * 1000) return;
      emergencyNotificationTimesRef.current.set(alert._id, now);
      if (!android) sendWanderingNotification({ patientName: getUIText(language, "yourPatient"), alert, language }).catch(
        (error) => console.warn("Emergency notification could not be shown:", error),
      );
    };

    socket.on("wandering:alertCreated", handleWanderingAlert);
    socket.on("wandering:alertUpdated", handleWanderingAlert);
    return () => {
      socket.off("safety:changed",onSafety);
      socket.off("wandering:alertCreated", handleWanderingAlert);
      socket.off("wandering:alertUpdated", handleWanderingAlert);
    };
  }, [user?.role, language]);
  useEffect(() => {
    const controller = new AbortController();
    const loadPatientCode = async () => {
      if (user?.role !== "patient" || !user.patientId || (user.patientCode && user.profilePhotoUpdatedAt !== undefined)) {
        return;
      }

      try {
        const token = localStorage.getItem("mindset_ner_token");

        if (!token) return;

        const response = await fetch(
          `${API_URL}/api/patients/${user.patientId}`,
          {
            signal: controller.signal,
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await response.json();
        if (controller.signal.aborted || token !== localStorage.getItem("mindset_ner_token")) return;

        if (!response.ok || !data.patient?.patientCode) {
          console.error("Patient code could not be loaded:", data);
          return;
        }

        const updatedUser = {
          ...user,
          patientCode: data.patient.patientCode,
          profilePhotoUpdatedAt: data.patient.profilePhotoUpdatedAt || null,
        };

        localStorage.setItem("mindset_ner_user", JSON.stringify(updatedUser));

        setUser(updatedUser);
      } catch (error) {
        if (!controller.signal.aborted) console.error("Failed to load patient code:", error);
      }
    };

    loadPatientCode();
    return () => controller.abort();
  }, [user]);

  const handleLogin = (loggedInUser) => {
    setSessionExpired(false);
    setUser(loggedInUser);
  };

  const emergencyPatientId = user?.role === "patient" ? user.patientId : null;
  useEffect(() => {
    if (!emergencyPatientId) return;
    const refresh = () => {
      if (!navigator.onLine) return;
      syncMindSessions(emergencyPatientId);
      if (!document.hidden) refreshActivities(emergencyPatientId);
    };
    refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener("online",refresh);
    window.addEventListener("focus",refresh);
    document.addEventListener("visibilitychange",refresh);
    socket.on("familiarity:updated",refresh);
    socket.on("activities:changed",refresh);
    socket.on("reminder:updated",refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online",refresh);
      window.removeEventListener("focus",refresh);
      document.removeEventListener("visibilitychange",refresh);
      socket.off("familiarity:updated",refresh);
      socket.off("activities:changed",refresh);
      socket.off("reminder:updated",refresh);
    };
  }, [emergencyPatientId]);
  const contactRequest = useRef(null);
  const [contactRevision, setContactRevision] = useState(0);
  const refreshContact = () => setContactRevision(value => value + 1);
  useEffect(() => {
    if (!emergencyPatientId) return;
    const controller = new AbortController();
    contactRequest.current = controller;
    const token = localStorage.getItem("mindset_ner_token");
    fetch(`${API_URL}/api/patients/${emergencyPatientId}`, {
      headers: { Authorization: `Bearer ${token}` }, signal: controller.signal, cache: "no-store",
    }).then(async response => {
      if (!response.ok) return;
      const { patient } = await response.json();
      if (patient && !controller.signal.aborted) {
        setEmergencyContact({ patientId: emergencyPatientId, phone: patient.caregiverPhone || patient.connectedCaregiverPhone });
      }
    }).catch(() => {});
    const refresh = () => setContactRevision(value => value + 1);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [emergencyPatientId, contactRevision]);

  const handleLogout = () => {
    logoutPush();
    setSafetyMessage("");
    setEmergencyContact(null);
    setPatientCodeCopyStatus("");
    socket.disconnect();
    socket.auth = {};
    socketUserIdRef.current = null;
    localStorage.removeItem("mindset_ner_token");
    localStorage.removeItem("mindset_ner_user");
    setUser(null);
    stopAllScreens();
  };

  useEffect(() => {
    if (!user) return;
    const expire = () => {
      handleLogout();
      setSessionExpired(true);
    };
    window.addEventListener("mindcare:session-expired", expire);
    return () => window.removeEventListener("mindcare:session-expired", expire);
  }, [user]);

  const isCaregiver = user?.role === "caregiver";
  const isPatient = user?.role === "patient";
  const copyPatientCode = async () => {
    if (!user?.patientCode) return;
    try {
      await navigator.clipboard.writeText(user.patientCode);
      setPatientCodeCopyStatus("patientCodeCopied");
    } catch {
      setPatientCodeCopyStatus("patientCodeCopyFailed");
    }
  };
  const navigatePatient = (open, activity = null) => {
    setElderSearch("");
    setMessageContactId(null);
    setMindActivity(activity);
    setGridOpen(false);
    for (const setter of [
      setShowPatientReminders, setShowVoiceNotes,
      setShowElderConnect, setShowElderMessages, setShowProfile,
    ]) setter(setter === open);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const accountId=user?._id || user?.id;
  useEffect(()=>watchPush(accountId,user?.role,event=>{
    if(user.role==="caregiver") {
      if(event.kind==="wander") navigateCaregiver("safety");
      return;
    }
    if(event.kind==="message") {
      navigatePatient(setShowElderMessages);
      setMessageContactId(event.contact);
    }
    if(event.kind==="reminder" || event.kind==="schedule_notice") navigatePatient(setShowPatientReminders);
    if(event.kind==="call") elderCallControl.current?.resume(event);
    if(event.kind==="wander") navigatePatient();
  }),[accountId,user?.role]);
  const inActivitiesView = !(showVoiceNotes || showPatientReminders || showElderConnect || showElderMessages || showProfile);
  const mobilePage = mobile && isPatient && inActivitiesView && !mindActivity
    ? (gridOpen ? "grid" : "home") : undefined;
  const openGrid = () => {
    navigatePatient();
    setGridOpen(true);
  };
  const managing = mindActivity === "manage" || mindActivity === "manageReminders";
  const manageLabel = pick(language,"Manage my care","నా సంరక్షణ","मेरी देखभाल");
  const openManager = () => navigatePatient(undefined,"manage");
  const manageButton = <button className="self-entry" onClick={openManager}><WorkspaceIcon name="pencil"/>{manageLabel}</button>;
  const patientItems = [
    ["activities", "brain", "cognitiveActivities", inActivitiesView && !managing],
    ["reminders", "bell", "reminders", showPatientReminders, setShowPatientReminders],
    ["notes", "microphone", "voiceNotes", showVoiceNotes, setShowVoiceNotes],
    ["profile", "person", "profile", showProfile, setShowProfile],
  ].map(([id, icon, label, active, open]) => ({
    id, icon, label: id === "notes" ? pick(language,"Voice Notes","వాయిస్ నోట్స్","वॉइस नोट्स") : uiT(label), active, onSelect: id === "activities" ? openGrid : () => navigatePatient(open),
  }));
  patientItems.splice(-1,0,{id:"manage",icon:"pencil",label:manageLabel,active:managing,onSelect:openManager});
  const navigateCaregiver = (section) => {
    setMessageContactId(null);
    setElderSearch("");
    setShowConnectPatient(section === "patients");
    setShowReminders(section === "reminders");
    setCaregiverSection(section);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const caregiverItems = [
    ["progress", "home", "caregiverDashboard"],
    ["patients", "link", "connectPatientHome"],
    ["reminders", "bell", "reminders"],
    ["mind", "brain", "cognitiveActivities"],
    ["safety", "shield", "patientSafety"],
    ["profile", "person", "profile"],
  ].map(([id, icon, label]) => ({
    id, icon, label: uiT(label), active: caregiverSection === id, onSelect: () => navigateCaregiver(id),
  }));

  const today = new Intl.DateTimeFormat(language, { dateStyle: "full" }).format(new Date());
  const summary = isPatient && <div className="activity-summary">
    <div className="activity-greeting">
      <h1>{uiT("patientGreeting").replace("{name}", user.name || uiT("greetingFallbackName"))}</h1>
      {mobilePage === "home" && manageButton}
      <p>{showProfile || showPatientReminders || showVoiceNotes || showElderMessages || showElderConnect
        ? pick(language,"Welcome back!","మళ్లీ స్వాగతం!","फिर से स्वागत है!") : pick(language,"Choose an activity you enjoy.","మీకు నచ్చిన కార్యకలాపాన్ని ఎంచుకోండి.","अपनी पसंद की गतिविधि चुनें।")}</p>
    </div>
    <div className="activity-code">
      <div><span>{uiT("patientCode")}</span><strong>{user.patientCode || uiT("patientCodeUnavailable")}</strong></div>
      {user.patientCode && <button type="button" className="workspace-outline" onClick={copyPatientCode}>{uiT("copyPatientCode")}</button>}
      {patientCodeCopyStatus && <small role="status">{uiT(patientCodeCopyStatus)}</small>}
    </div>
    <span className="workspace-date"><WorkspaceIcon name="calendar" size={19}/>{today}</span>
  </div>;

  const workspace = (view) => (
    <WorkspaceShell
      key={user.id || user._id || user.email}
      user={user}
      summary={summary}
      pickerRef={setPickerSlot}
      mobilePage={mobilePage}
      homeLabel={pick(language,"Home","హోమ్","होम")}
      onHome={() => navigatePatient()}
      items={isCaregiver ? caregiverItems : patientItems}
      languageControl={<DashboardLanguageSelector language={language} onChange={changeLanguage} />}
      onLogout={handleLogout}
      logoutLabel={uiT("logout")}
      emergency={isPatient ? {
        onMenuOpen: refreshContact,
        phone: emergencyContact?.patientId === emergencyPatientId ? emergencyContact?.phone : null,
        homeLabel:words(language)("takeHome"),
        onHome:()=>homeAction.current?.(),
        title: uiT("emergencyCallTitle"),
        shortTitle: pick(language,"Emergency Call","అత్యవసర కాల్","आपातकालीन कॉल"),
        callLabel: uiT("emergencyCallHelp"),
        confirm: words(language)("confirmCall"),
        setupLabel: pick(language,"Add emergency contact","అత్యవసర పరిచయం","आपात संपर्क जोड़ें"),
        onSetup: () => navigatePatient(setShowProfile),
      } : null}
    >
      {isPatient ? <PatientGuide showShortcuts={!showElderMessages && !mobilePage && !managing} key={user.patientId} id={user.patientId} homeAction={homeAction} language={language}
        phone={emergencyContact?.patientId===user.patientId?emergencyContact.phone:null}
        onMessages={()=>navigatePatient(setShowElderMessages)}><Suspense fallback={<p role="status">{uiT("loading")}</p>}>{view}</Suspense></PatientGuide> : <>
        {safetyMessage && <div className="safety-toast" role="status">{safetyMessage}
          <button onClick={()=>navigateCaregiver("safety")}>{uiT("patientSafety")}</button>
          <button onClick={()=>setSafetyMessage("")}>{uiT("close")}</button>
        </div>}
        <Suspense fallback={<p role="status">{uiT("loading")}</p>}>{view}</Suspense>
      </>}
      {isPatient && <ElderConnect visible={showElderConnect} callControl={elderCallControl} searchQuery={elderSearch} onSearchChange={setElderSearch} onMessage={(contactId) => {
        navigatePatient(setShowElderMessages);
        setMessageContactId(contactId);
      }} language={language} />}
      {isPatient && <>
        <OfflineStatus key={"status"+user.patientId} language={language} />
        <PatientReminders key={user.patientId} language={language} />
        <CaregiverRequests onAccepted={refreshContact} language={language} />
      </>}
    </WorkspaceShell>
  );

  if (!user) {
    return <Login sessionExpired={sessionExpired} onLogin={handleLogin} language={language} onLanguageChange={changeLanguage} />;
  }
  if (isCaregiver) {
    if (caregiverSection === "profile") {
      return workspace(<CaregiverProfile language={language} onSave={(profile) => {
        const updatedUser = { ...user, ...profile };
        localStorage.setItem("mindset_ner_user", JSON.stringify(updatedUser));
        setUser(updatedUser);
      }} />);
    }
    if (showConnectPatient) {
      return workspace(<CaregiverConnectPatient language={language} />);
    }
    if (showReminders) {
      return workspace(<ReminderManager pickerSlot={pickerSlot} onBack={() => navigateCaregiver("progress")} language={language} />);
    }
    return workspace(<CaregiverDashboard pickerSlot={pickerSlot} language={language} section={caregiverSection}
      onSafety={()=>navigateCaregiver("safety")}/>);
  }
  if (showPatientReminders && isPatient) {
    return workspace(
      <><button className="self-entry" onClick={()=>navigatePatient(undefined,"manageReminders")}>
        <WorkspaceIcon name="pencil"/>{manageLabel} · {uiT("reminders")}</button>
      <PatientReminderList onBack={() => setShowPatientReminders(false)} language={language} /></>
    );
  }
  if (showVoiceNotes && isPatient) {
    return workspace(<main className="notes-page">
      <VoiceNotes onAudioBusy={setVoiceBusy} key={user.patientId} language={language}/>
    </main>);
  }
  if (showElderConnect && isPatient) {
    return workspace(null);
  }
  if (showElderMessages && isPatient) {
    return workspace(
      <ElderMessages key={messageContactId} initialContactId={messageContactId} query={elderSearch} onQueryChange={setElderSearch} onConnect={() => navigatePatient(setShowElderConnect)} onCall={(person, mode) => elderCallControl.current?.start(person, mode)} language={language} />,
    );
  }
  if (showProfile && isPatient) {
    return workspace(
      <PatientProfile manageButton={manageButton} onBack={() => setShowProfile(false)} language={language} onProfileSaved={name=>{
        const updated = {...user,name};
        localStorage.setItem("mindset_ner_user", JSON.stringify(updated));
        setUser(updated);
      }} onCaregiverPhoneUpdated={(phone) => { contactRequest.current?.abort(); setEmergencyContact({ patientId: emergencyPatientId, phone }); }} onPhotoUpdated={(profilePhotoUpdatedAt) => {
        const updatedUser = { ...user, profilePhotoUpdatedAt };
        localStorage.setItem("mindset_ner_user", JSON.stringify(updatedUser));
        setUser(updatedUser);
      }} />,
    );
  }

  if (isPatient && managing) {
    return workspace(<SelfCare patientId={user.patientId} language={language}
      initial={mindActivity==="manageReminders" ? "reminders" : "activities"}
      onBack={()=>navigatePatient(mindActivity==="manageReminders" ? setShowPatientReminders : undefined)}
      onProfile={()=>navigatePatient(setShowProfile)}/>);
  }
  if (mindActivity && isPatient) {
    const activityProps = { autoVoice, language, patientId: user.patientId, onBack: openGrid };
    if (["kitchen","objects"].includes(mindActivity)) return workspace(<Recall key={mindActivity} activity={mindActivity} {...activityProps}/>);
    if (mindActivity === "memory") return workspace(<MemoryGame {...activityProps} />);
    if (mindActivity === "routineRecall") return workspace(<DailyRoutineRecall {...activityProps} />);
    if (mindActivity === "familyFamiliarity") return workspace(<FamilyFamiliarityTraining {...activityProps} />);
    if (["music", "memoryLane"].includes(mindActivity)) return workspace(<MindMediaActivity key={mindActivity} activity={mindActivity} {...activityProps} />);
    return workspace(<MindPictureActivity key={mindActivity} activity={mindActivity} {...activityProps} />);
  }

  if (mobilePage === "home") return workspace(null);
  return workspace(
    <main className="patient-workspace-home">
      {manageButton}
      <MindActivitiesDashboard patientId={user.patientId} language={language}
        enabled={autoVoice} onVoiceChange={changeAutoVoice} voiceBusy={voiceBusy}
        onSelect={(activity) => navigatePatient(undefined, activity)} />
    </main>
  );
}

export default App;
