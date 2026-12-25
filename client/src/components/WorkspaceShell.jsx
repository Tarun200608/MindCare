import { PatientBackSlot, HeaderBack } from "./PatientBack";
import PatientLauncher from "./PatientLauncher";
import { useState, useEffect, useRef } from "react";
import PatientAvatar from "./PatientAvatar";

const icons = {
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  link: "M10 13a4.5 4.5 0 0 0 6.5 0l4-4a4.5 4.5 0 0 0-6.4-6.4L12 4.8M14 11a4.5 4.5 0 0 0-6.5 0l-4 4a4.5 4.5 0 0 0 6.4 6.4l2.1-2.2",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.2",
  notes: "M9 18V6l12-3v13M9 10l12-3M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0m12-2a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  landscape: "M3 4h18v16H3ZM3 17l6-6 4 4 3-3 5 5M16 8h.1",
  bars: "M3 14h3v7H3Zm7-5h3v12h-3Zm7-6h3v18h-3Z",
  settings: "M10 2h4l.7 3 2.1 1.2 3-.9 2 3.5-2.3 2v2.4l2.3 2-2 3.5-3-.9-2.1 1.2-.7 3h-4l-.7-3-2.1-1.2-3 .9-2-3.5 2.3-2v-2.4l-2.3-2 2-3.5 3 .9L9.3 5ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  capsule: "M4 13 13 4a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7-7Zm5-5 7 7",
  pencil: "m4 16 12-12q2-2 4 0t0 4L8 20l-5 1Zm10-10 4 4M4 16l4 4",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  layers: "M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
  list: "M4 5h1m4 0h12M4 12h1m4 0h12M4 19h1m4 0h12",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  filter: "M3 4h18l-7 8v8l-4-2v-6Z",
  expand: "M14 3h7v7m0-7L10 14M10 5H4v15h15v-6",
  save: "M4 3h13l4 4v14H4ZM8 3v6h8V3M8 21v-8h9v8",
  brain: "M12 5a3 3 0 0 0-5.8-1A4 4 0 0 0 4 11a4 4 0 0 0 2 7 3 3 0 0 0 6 1V5Zm0 0a3 3 0 0 1 5.8-1A4 4 0 0 1 20 11a4 4 0 0 1-2 7 3 3 0 0 1-6 1M7 7c2 0 3 1 3 3M17 7c-2 0-3 1-3 3M7 14c1-1 3-1 5 0m5 0c-1-1-3-1-5 0",
  home: "m3 10 9-7 9 7v10h-6v-6H9v6H3Z",
  calendar: "M4 6h16v15H4zM4 11h16M8 3v5m8-5v5m-8 7h3m3 0h2",
  smile: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM8 10h.01M16 10h.01M8 14a5 5 0 0 0 8 0",
  bell: "M5 17h14l-2-3V9a5 5 0 1 0-10 0v5zm5 3a2 2 0 0 0 4 0",
  people: "M14 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM4 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m-1-15a3 3 0 0 1 0 6m3 3a4 4 0 0 1 2 4v2",
  message: "M4 4h16v12H9l-5 4zm4 5h8m-8 3h5",
  camera: "M3 7h4l2-3h6l2 3h4v13H3Zm13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  person: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2Z",
  chart: "M4 3v17h17M8 15l4-5 4 2 5-7",
  shield: "m12 3 8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6Zm-4 9 3 3 5-6",
  grid: "M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z",
  target: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-4 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-4 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  box: "m12 3 8 4.5v9L12 21l-8-4.5v-9ZM4 7.5l8 4.5 8-4.5M12 12v9",
  exit: "M11 4H4v16h7m3-12 5 4-5 4m-5-4h10",
  menu: "M4 6h16M4 12h16M4 18h16",
  microphone: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8",
  speaker: "M3 9h4l5-4v14l-5-4H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
  play: "M8 5v14l11-7Z",
  pause: "M9 5v14m6-14v14",
  replay: "M4 10a8 8 0 1 1 1 8M4 4v6h6",
  phone: "M6 3h4l2 5-3 2a13 13 0 0 0 5 5l2-3 5 2v4c0 2-2 3-4 3C10 20 4 14 3 7c0-2 1-4 3-4Z",
  video: "M3 6h13v12H3Zm13 4 5-4v12l-5-4",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  plus: "M12 5v14M5 12h14",
  check: "M5 12l4 4L19 6",
  cross: "m6 6 12 12M18 6 6 18",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2",
  send: "M3 11 21 3l-8 18-2-8-8-2Zm8 2 10-10",
  trash: "M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6",
  heart: "M12 21 4 13a5 5 0 0 1 8-6 5 5 0 0 1 8 6Z",
};

export function WorkspaceIcon({ name, size = 22 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>;
}

export function WorkspaceBrand() {
  return <span className="workspace-brand"><WorkspaceIcon name="brain" size={32} /> MindCare</span>;
}

export default function WorkspaceShell({ pickerRef, backLabel, mobilePage, homeLabel, onHome, user, items, summary, languageControl, onLogout, logoutLabel, emergency, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const admin = user.role === "caregiver" && items.find(item => item.active);
  const [backNode, setBackNode] = useState(null);
  const patient = user.role === "patient";
  const swipe = useRef(null);
  function toggleMenu() {
    if (!menuOpen) emergency?.onMenuOpen?.();
    setMenuOpen(!menuOpen);
  }
  function startSwipe(event) {
    swipe.current = null;
    if (!patient || event.touches.length !== 1 || !window.matchMedia("(max-width:1024px)").matches) return;
    if (event.target.closest('input,textarea,select,video,audio,canvas,dialog,[contenteditable],[role="slider"],[draggable="true"],.leaflet-container,.elder-call-overlay')) return;
    for (let el = event.target; el && el !== event.currentTarget; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return;
    }
    const touch = event.touches[0];
    swipe.current = { x:touch.clientX, y:touch.clientY, open:menuOpen };
  }
  function finishSwipe(event) {
    const start = swipe.current;
    swipe.current = null;
    if (!start || event.touches.length || start.open !== menuOpen) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 60 && Math.abs(dx) > 2 * Math.abs(dy) && (dx > 0) === menuOpen) toggleMenu();
  }
  const trigger = useRef(null);
  const close = useRef(null);
  useEffect(() => {
    if (!menuOpen || !patient) return;
    const desktop = window.matchMedia("(min-width:1025px)");
    const resize = () => { if (desktop.matches) setMenuOpen(false); };
    desktop.addEventListener("change",resize);
    const previous = document.body.style.overflow;
    const button = trigger.current;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    const dismiss = e => { if (e.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", dismiss);
    return () => {
      window.removeEventListener("keydown", dismiss);
      desktop.removeEventListener("change",resize);
      document.body.style.overflow = previous;
      button?.focus({preventScroll:true});
    };
  }, [menuOpen,patient]);
  const phone = emergency?.phone?.replace(/[\s().-]/g, "") || "";
  const canDial = /^\+?\d+$/.test(phone);
  const profile = items.find(item => item.id === "profile");
  const home = {id:"home", icon:"home", label:homeLabel, active:!profile?.active, onSelect:onHome};
  const emergencyIcon = emergency && <><WorkspaceIcon name="phone" size={24} /><span><strong>{summary && canDial ? emergency.shortTitle : emergency.title}</strong><small hidden={Boolean(summary && canDial)}>{canDial ? emergency.callLabel : emergency.setupLabel}</small></span></>;
  return (
    <div className="workspace" data-admin={admin?.id} data-mobile={mobilePage} data-activities={summary ? "home" : undefined} data-role={user.role} onTouchStart={startSwipe} onTouchEnd={finishSwipe}
      onTouchCancel={() => { swipe.current = null; }}>
      <header className="workspace-header" inert={patient && menuOpen}>
        {backLabel ? <div className="patient-back-slot" ref={setBackNode}>
          <HeaderBack label={backLabel} onClick={onHome}/>
        </div> :
        <button ref={trigger} className="workspace-menu" aria-label="Navigation" aria-expanded={menuOpen} aria-controls="workspace-nav" onClick={toggleMenu}><WorkspaceIcon name="menu" /></button>}
        {admin ? <>
          <div className="admin-crumb">
            <button aria-label={items[0].label} onClick={items[0].onSelect}><WorkspaceIcon name="home"/></button>
            <span aria-hidden="true">›</span>{admin.label}
          </div>
          <div id="admin-selection" ref={pickerRef} />
        </> : <WorkspaceBrand />}
        {summary}
        <div className="workspace-account">
          {admin && <WorkspaceIcon name="globe"/>}
          {languageControl}
          {admin ? <button className="admin-profile" onClick={profile.onSelect} aria-label={profile.label}>
            <b>{user.name?.[0]}</b><span>{user.name}</span>⌄
          </button> : <>
          <PatientAvatar className="workspace-avatar" patientId={user.patientId} name={user.name} photoUpdatedAt={user.profilePhotoUpdatedAt} />
          <span className="workspace-account-name">{user.name}</span></>}
        </div>
      </header>
      {patient && menuOpen && <div className="patient-scrim" onClick={()=>setMenuOpen(false)} />}
      <aside className={`workspace-sidebar${menuOpen ? " is-open" : ""}`}>
        {admin && <WorkspaceBrand/>}
        {patient && <div className="patient-drawer-title"><WorkspaceBrand />
          <button ref={close} type="button" aria-label="Close menu" onClick={()=>setMenuOpen(false)}><WorkspaceIcon name="cross" size={30}/></button>
        </div>}
        <nav id="workspace-nav" aria-label="Workspace">
          {items.map(({ id, label, icon, active, onSelect }) => (
            <button key={id} data-item={id} type="button" aria-current={active ? "page" : undefined} onClick={() => { setMenuOpen(false); onSelect(); }}>
              <WorkspaceIcon name={icon} /> <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="workspace-sidebar-actions">
          {emergency?.onHome && <button className="sidebar-home" onClick={()=>{setMenuOpen(false);emergency.onHome();}}>
            <WorkspaceIcon name="home" size={30}/>{emergency.homeLabel}
          </button>}
          {emergency && (canDial ?
            <a className="workspace-emergency" href={`tel:${phone}`}>{emergencyIcon}</a> :
            <button type="button" className="workspace-emergency" onClick={() => { setMenuOpen(false); emergency.onSetup(); }}>{emergencyIcon}</button>)}
          <button className="workspace-logout" onClick={onLogout}><WorkspaceIcon name="exit" /> {logoutLabel}</button>
        </div>
      </aside>
      <div className="workspace-content" inert={patient && menuOpen ? true : undefined}>
        {mobilePage !== "grid" && summary}
        <PatientBackSlot.Provider value={backLabel && backNode ? {node: backNode, label: backLabel} : null}>
          {children}
        </PatientBackSlot.Provider>
        {mobilePage === "home" && <PatientLauncher items={items} emergency={emergency} phone={canDial ? phone : null}/>}
      </div>
      {patient && <nav inert={menuOpen} className="patient-tabs" aria-label="Main">
        {[home, profile].map(({id,icon,label,active,onSelect})=>
          <button type="button" key={id} aria-current={active?"page":undefined} onClick={onSelect}>
            <WorkspaceIcon name={icon} size={26}/><span>{label}</span>
          </button>)}
      </nav>}
    </div>
  );
}
