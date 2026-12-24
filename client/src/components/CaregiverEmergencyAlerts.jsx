import { WorkspaceIcon as Icon } from "./WorkspaceShell";
import "./Safety.css";
import { useCallback, useEffect, useState } from "react";
import { API_URL } from "../api";
import { socket } from "../socket";
import {useSafety} from "../safety/useSafety";
import EmergencyAlertMap from "./EmergencyAlertMap";
import { getUIText } from "../uiTranslations";
import {
  requestEmergencyNotificationPermission,
  hasEmergencyNotificationPermission,
  sendEmergencyTestNotification,
} from "../emergencyNotifications";

const formatTime = (value) => new Date(value).toLocaleString();
const formatDistance = (value, t) => (value >= 1000
  ? t("distanceKilometersOutside").replace("{distance}", (value / 1000).toFixed(2))
  : t("distanceMetersOutside").replace("{distance}", Math.round(value)));
const directionsUrl = (alert) => {
  const origin = `${alert.safeZone.latitude},${alert.safeZone.longitude}`;
  const destination = `${alert.lastKnownLocation.latitude},${alert.lastKnownLocation.longitude}`;
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=driving`;
};

function CaregiverEmergencyAlerts({ patient, self = false, onZoneSaved, language = "en-IN" }) {
  const t = (key, params) => getUIText(language, key, params);
  const alertStatusLabel = (value) => ({
    active: t("activeAlert"),
    acknowledged: t("acknowledged"),
    resolved: t("resolved"),
  })[value] || value;
  const [alerts, setAlerts] = useState([]);
  const [zone, setZone] = useState(() => ({
    enabled: Boolean(patient?.safeZone?.enabled),
    latitude: patient?.safeZone?.latitude ?? "",
    longitude: patient?.safeZone?.longitude ?? "",
    radiusMeters: patient?.safeZone?.radiusMeters ?? 100,
  }));
  const [message, setMessage] = useState("");
  const [savedZone, setSavedZone] = useState(patient?.safeZone);
  const hasSavedLocation = savedZone?.latitude != null && savedZone?.longitude != null;
  const [saving, setSaving] = useState(false);
  const syncZone = useCallback((latest) => {
    if (saving || Date.parse(latest.updatedAt) < Date.parse(savedZone?.updatedAt)) return;
    if (latest.enabled === savedZone?.enabled && latest.updatedAt === savedZone?.updatedAt) return;
    setZone(current => {
      const next = { ...current, enabled: Boolean(latest.enabled) };
      // Keep unsaved coordinates while refreshing the monitoring switch.
      for (const key of ["latitude", "longitude", "radiusMeters"]) {
        if (String(current[key]) === String(savedZone?.[key] ?? "")) next[key] = latest[key] ?? "";
      }
      return next;
    });
    setSavedZone(latest);
  }, [saving, savedZone]);
  const {state:safety,action}=useSafety(patient?._id);
  useEffect(()=>{
    if(safety?.safeZone)syncZone(safety.safeZone);
  },[safety?.safeZone,syncZone]);
  useEffect(()=>{
    const event=safety?.event;
    if(!self && event?._id&&!event.caregiverShownAt)action("seen",event._id).catch(()=>{});
  },[safety?.event?._id,action]);
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const token = localStorage.getItem("mindset_ner_token");

  useEffect(() => {
    if (self || !patient?._id) return undefined;
    const load = async () => {
      const response = await fetch(`${API_URL}/api/wandering/${patient._id}/alerts`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (response.ok) setAlerts(data.alerts || []);
    };
    const upsert = ({ alert }) => {
      if (!alert || (alert.patientId && alert.patientId !== patient._id)) return;
      setAlerts((current) => [alert, ...current.filter((item) => item._id !== alert._id)]);
    };
    load().catch((error) => console.error("Failed to load emergency alerts:", error));
    socket.on("wandering:alertCreated", upsert);
    socket.on("wandering:alertUpdated", upsert);
    return () => {
      socket.off("wandering:alertCreated", upsert);
      socket.off("wandering:alertUpdated", upsert);
    };
  }, [patient?._id, patient?.name, token, patient?.safeZone]);

  useEffect(() => {
    if (self) return;
    hasEmergencyNotificationPermission()
      .then(setNotificationsEnabled)
      .catch((error) => console.warn("Could not read notification permission:", error));
  }, []);

  const persistZone = async (enabled, settingsOnly) => {
    setSaving(true); setMessage("");
    const body = settingsOnly ? { enabled } : {
      enabled,
      latitude: Number(zone.latitude),
      longitude: Number(zone.longitude),
      radiusMeters: Number(zone.radiusMeters),
    };
    try {
      const send = (method, payload) => fetch(`${API_URL}/api/wandering/${patient._id}/safe-zone`, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
        keepalive: true,
      });
      let response = await send(settingsOnly ? "PATCH" : "PUT", body);
      let data = await response.json();
      if (settingsOnly && hasSavedLocation && response.status === 404 && data.message === "API route not found") {
        const { latitude, longitude, radiusMeters } = savedZone;
        response = await send("PUT", { enabled, latitude, longitude, radiusMeters });
        data = await response.json();
      }
      if (!response.ok) throw new Error(data.message || t("unableToSaveSafeZone"));
      onZoneSaved?.(data.safeZone);
      window.dispatchEvent(new Event("focus"));
      setZone((current) => settingsOnly ? { ...current, enabled: data.safeZone.enabled } : data.safeZone);
      setSavedZone(data.safeZone);
      setMessage(data.safeZone.enabled ? t("safeZoneActive") : t("safeZoneMonitoringOff"));
    } catch (error) {
      setZone((current) => ({ ...current, enabled: zone.enabled }));
      setMessage(error.message);
    } finally { setSaving(false); }
  };
  const saveZone = (event) => {
    event.preventDefault();
    if (!saving) persistZone(zone.enabled, false);
  };
  const toggleMonitoring = (event) => {
    const enabled = event.target.checked;
    const settingsOnly = !enabled || hasSavedLocation;
    if (!settingsOnly && !event.target.form.reportValidity()) return;
    setZone((current) => ({ ...current, enabled }));
    persistZone(enabled, settingsOnly);
  };

  const updateAlert = async (alertId, action) => {
    const response = await fetch(`${API_URL}/api/wandering/${patient._id}/alerts/${alertId}/${action}`, { method: "PUT", headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json();
    if (response.ok) setAlerts((current) => current.map((item) => item._id === data.alert._id ? data.alert : item));
  };

  const currentAlerts = alerts.filter((alert) => alert.status !== "resolved");
  const [days, setDays] = useState("0");
  const [status, setStatus] = useState("");
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - Number(days));
  const filtered = alerts.filter(alert =>
    (!status || alert.status === status) && (days === "0" || new Date(alert.createdAt) >= cutoff));
  const visibleAlerts = showAllAlerts ? filtered : filtered.slice(0, 5);
  const enableNotifications = async () => {
    const enabled = await requestEmergencyNotificationPermission();
    setNotificationsEnabled(enabled);
    setMessage(enabled ? t("emergencyNotificationsEnabled") : t("notificationPermissionBrowserSettings"));
  };
  const testNotifications = async () => {
    const enabled = await requestEmergencyNotificationPermission();
    setNotificationsEnabled(enabled);
    if (!enabled) {
      setMessage(t("notificationPermissionAndroidSettings"));
      return;
    }
    const sent = await sendEmergencyTestNotification(language);
    setMessage(sent ? t("testEmergencyNotificationSent") : t("testNotificationNotSent"));
  };
  return (
    <section id="caregiver-safety">
      <form className="safety-panel" onSubmit={saveZone}>
        <header>
          <span className="safety-icon"><Icon name="pin" size={32}/></span>
          <div><h2>{t("emergencyAlerts")}</h2>{!self && <p>{t("zoneIntro")}</p>}</div>
        </header>
        {currentAlerts.length > 0 && <strong role="status">{t("alertsNeedAttentionCount", { count: currentAlerts.length })}</strong>}
        <div className="safety-controls">
          {!self && <><button type="button" className={notificationsEnabled ? "mint" : ""} onClick={enableNotifications}><Icon name="bell"/>{notificationsEnabled ? t("notificationsEnabled") : t("enableNotifications")}</button>
          <button type="button" onClick={testNotifications}><Icon name="send"/>{t("sendTestNotification")}</button></>}
          <label>{t("monitorZone")}<input type="checkbox" role="switch" checked={zone.enabled} disabled={saving} onChange={toggleMonitoring} /></label>
        </div>
        <div className="safety-fields">
          <strong><Icon name="pin" size={19}/>{t("zoneLocation")}</strong>
          <div>
          <input aria-label={t("latitude")} min="-90" max="90" type="number" disabled={saving} step="any" placeholder={t("latitude")} value={zone.latitude} onChange={(event) => setZone({ ...zone, latitude: event.target.value })} required />
        <input aria-label={t("longitude")} min="-180" max="180" type="number" disabled={saving} step="any" placeholder={t("longitude")} value={zone.longitude} onChange={(event) => setZone({ ...zone, longitude: event.target.value })} required />
          </div>
          <label>{t("radiusMetres")}<input aria-label={t("radiusMetres")} type="number" disabled={saving} min="25" max="100000" placeholder={t("radiusMetres")} value={zone.radiusMeters} onChange={(event) => setZone({ ...zone, radiusMeters: event.target.value })} required />
          </label>
          <button type="submit" disabled={saving}><Icon name="save" size={19}/>{saving ? t("saving") : t("saveSafeZone")}</button>
        </div>
      </form>
      <p className="safe-zone-message" role="status" hidden={!message}>{message}</p>
      {!self && <div className="safety-panel safety-history">
        <header>
          <Icon name="clock" size={25}/><h2>{t("recentWandering")}</h2>
          <label><Icon name="calendar"/><select aria-label={t("anyDate")} value={days} onChange={event => { setDays(event.target.value); setShowAllAlerts(false); }}>
            <option value="0">{t("anyDate")}</option><option value="7">{t("weekRange")}</option><option value="30">{t("monthRange")}</option>
          </select></label>
          <label><Icon name="filter"/><select aria-label={t("anyStatus")} value={status} onChange={event => { setStatus(event.target.value); setShowAllAlerts(false); }}>
            <option value="">{t("anyStatus")}</option>
            {["active","acknowledged","resolved"].map(key => <option key={key} value={key}>{alertStatusLabel(key)}</option>)}
          </select></label>
        </header>
        {!visibleAlerts.length && <p>{t("noMatches")}</p>}
        {visibleAlerts.map((alert) => <article className={alert.status} key={alert._id}>
          <div className="safety-details">
            <span className="safety-icon"><Icon name="bell"/></span>
            <strong>{t("wanderingAlert")} — <b>{alertStatusLabel(alert.status)}</b></strong>
            <p><Icon name="calendar" size={18}/>{formatTime(alert.createdAt)}</p>
            <p><Icon name="clock" size={18}/>{alert.resolvedAt ? t("alertMinutes", {count: Math.round((new Date(alert.resolvedAt) - new Date(alert.createdAt))/60000)}) : formatDistance(alert.distanceFromSafeZoneMeters, t)}</p>
            <p><Icon name="pin" size={18}/><span>{t("lastKnown")}:<br/>{alert.lastKnownLocation.latitude.toFixed(5)}, {alert.lastKnownLocation.longitude.toFixed(5)}<br/><small>{formatTime(alert.lastKnownLocation.capturedAt)}</small></span></p>
            {alert.homeArrivalAt && <p>{formatTime(alert.homeArrivalAt)} · ⌂</p>}
          </div>
          <EmergencyAlertMap alert={alert} language={language}>
            <a className="emergency-directions-link" href={directionsUrl(alert)} target="_blank" rel="noreferrer"><Icon name="send" size={18}/>{t("directions")}</a>
            {alert.status !== "resolved" && <button onClick={() => updateAlert(alert._id, "resolve")}>{t("resolve")}</button>}
          </EmergencyAlertMap>
        </article>)}
        {filtered.length > 5 && <button type="button" className="mint" onClick={() => setShowAllAlerts((showing) => !showing)}>{showAllAlerts ? t("showLess") : t("showAllAlertsCount", { count: filtered.length })}</button>}
      </div>}
    </section>
  );
}

export default CaregiverEmergencyAlerts;
