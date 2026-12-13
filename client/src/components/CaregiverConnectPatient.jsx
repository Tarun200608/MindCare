import { useState } from "react";
import { WorkspaceIcon as Icon } from "./WorkspaceShell";
import { API_URL } from "../api";
import { getUIText } from "../uiTranslations";

function CaregiverConnectPatient({ onBack, language = "en-IN" }) {
  const t = (key) => getUIText(language, key);
  const [patientId, setPatientId] = useState("");
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("mindset_ner_token");

  const searchPatient = async () => {
    if (!patientId.trim()) {
      setError(t("pleaseEnterPatientId"));
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");
      setPatient(null);

      const response = await fetch(
        `${API_URL}/api/connections/search-patient/${encodeURIComponent(patientId.trim())}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || t("patientNotFound"));
      }

      setPatient(data.patient);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const sendRequest = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/api/connections/request`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            patientId: patient._id,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || t("failedToSendConnectionRequest"));
      }

      setMessage(t("connectionRequestSentSuccessfully"));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="connect-patient-page">
      <main className="connect-patient-shell">
        <section className="connect-patient-hero">
        <button className="connect-back-button" onClick={onBack}>
          <span aria-hidden="true">←</span> {t("back")}
        </button>

          <p className="connect-eyebrow">{t("caregiverTools").toUpperCase()}</p>
          <h1>{t("connectPatient")}</h1>
          <p>{t("connectPatientHelp")}</p>
        </section>

        <div className="connect-body">
        <section className="connect-workspace" aria-label={t("connection")}>
          <div className="connect-search-card">
            <div className="connect-card-heading">
              <span className="connect-step">1</span>
              <div><h2>{t("findPatient")}</h2><p>{t("findPatientHelp")}</p></div>
            </div>
            <label htmlFor="patientId">{t("patientCode")}</label>
            <div className="connect-search-row">
              <div className="connect-code"><Icon name="person" size={26}/>
              <input
                id="patientId"
                type="text"
                value={patientId}
                disabled={loading}
                onChange={(event) => {
                  setPatientId(event.target.value);
                  setPatient(null);
                  setError("");
                  setMessage("");
                }}
                onKeyDown={(event) => { if (event.key === "Enter") searchPatient(); }}
                placeholder={t("patientCodeExample")}
                autoComplete="off"
              />
              </div>
              <button onClick={searchPatient} disabled={loading}><Icon name="search" size={27}/>{loading && !patient ? t("searching") : t("searchPatient")}</button>
            </div>
            <p className="connect-help"><Icon name="info" size={21}/>{t("privacyHelp")}</p>
          {error && <p className="connect-message connect-error" role="alert">{error}</p>}
          {message && <p className="connect-message connect-success" role="status">{message}</p>}

          </div>
          {patient ? (
            <article className="connect-result-card">
              <div className="connect-card-heading">
                <span className="connect-step">2</span>
                <div><p className="connect-result-label">{t("patientFound").toUpperCase()}</p><h2>{patient.name}</h2></div>
                {patient.isActive && <span className="connect-active">{t("active")}</span>}
              </div>
              <dl className="connect-patient-details">
                <div><dt>{t("patientCode")}</dt><dd>{patient.patientCode}</dd></div>
                <div><dt>{t("age")}</dt><dd>{patient.age || t("notProvided")}</dd></div>
                <div><dt>{t("gender")}</dt><dd>{patient.gender || t("notProvided")}</dd></div>
                <div><dt>{t("language")}</dt><dd>{patient.language || t("notProvided")}</dd></div>
              </dl>
              <button className="connect-request-button" onClick={sendRequest} disabled={loading || Boolean(message)}>
                <Icon name="link"/>{message ? t("requestSent") : t("sendConnectionRequest")}
              </button>
            </article>
          ) : (
            <aside className="connect-empty-card">
              <svg className="connect-preview" viewBox="0 0 100 90" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true">
                <path opacity=".35" d="M20 48V16q0-10 10-10h56q10 0 10 10v55q0 10-10 10H42M46 61h36M46 70h36"/>
                <circle cx="58" cy="27" r="8"/><path d="M45 48a13 12 0 0 1 26 0M15 75 5 85" strokeWidth="5"/><circle cx="24" cy="66" r="12"/>
              </svg>
              <div><strong>{t("searchResultHere")}</strong><p>{t("verifyPatient")}</p></div>
            </aside>
          )}
        </section>

        <footer className="connect-security-note">
          <Icon name="shield" size={38}/>
          <p><strong>{t("privateSecure")}</strong> {t("privateSecureHelp")}</p>
        </footer>
        </div>
      </main>
    </div>
  );
}

export default CaregiverConnectPatient;
