import { useState } from "react";
import { CapacitorHttp } from "@capacitor/core";
import careHero from "../assets/cognitive-care-hero.jpg";
import { WorkspaceBrand, WorkspaceIcon } from "./WorkspaceShell";
import DashboardLanguageSelector from "./DashboardLanguageSelector";
import { API_URL } from "../api";
import { getUIText, normalizeUILanguage } from "../uiTranslations";

// Only retry the readiness check. Replaying a POST can create duplicate profiles.
async function waitForRegistrationServer() {
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const response = await fetch(API_URL + "/", {
        cache: "no-store", signal: AbortSignal.timeout(10000),
      });
      if (response.ok && response.headers.get("content-type")?.includes("application/json")) return;
      if (response.status < 500) break;
    } catch {
      // A sleeping service can drop the initial connection.
    }
    if (attempt < 5) await new Promise(resolve => setTimeout(resolve, 2500));
  }
  throw new Error("MindCare cannot reach the registration server. Check your connection and try again in a minute.");
}

const patientLanguages = { "en-IN": "English", "te-IN": "Telugu", "hi-IN": "Hindi" };
const Icon = ({ name, size = 22 }) => {
  const paths = {
    user: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21c0-4.1 3.6-7 8-7s8 2.9 8 7" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
        <circle cx="12" cy="12" r="2.5" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3 20 6v5c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10V6l8-3Z" />
        <path d="m8.5 12 2.2 2.2 4.8-4.8" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M3 20c0-3.8 2.7-6 6-6s6 2.2 6 6M15 15c3.2-.2 5 1.8 5 5" />
      </>
    ),
    heart: (
      <path d="M20.8 5.8a5.4 5.4 0 0 0-7.6 0L12 7l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 22l8.8-8.6a5.4 5.4 0 0 0 0-7.6Z" />
    ),
  };
  return (
    <svg
      className="login-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
};

const Field = ({ label, icon, children }) => (
  <label className="login-field">
    <span className="login-field-label">
      <Icon name={icon} size={20} />
      {label}
    </span>
    {children}
  </label>
);

function Login({ sessionExpired, onLogin, language: selectedLanguage = "en-IN", onLanguageChange }) {
  const t = (key) => getUIText(selectedLanguage, key);
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("patient");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("female");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(sessionExpired ? t("sessionExpired") : "");
  const [message, setMessage] = useState("");
  const resetForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setAge("");
    setGender("female");
    setRole("patient");
    setPhone("");
    setError("");
    setMessage("");
  };
  const switchMode = (registering) => {
    setIsRegistering(registering);
    setShowPassword(false);
    resetForm();
  };
  const handleLogin = async (event) => {
    event.preventDefault();
    if (!email || !password)
      return setError(t("pleaseEnterEmailPassword"));
    try {
      setLoading(true);
      setError("");
      const response = await CapacitorHttp.post({
        url: `${API_URL}/api/auth/login`,
        connectTimeout: 5000,
        readTimeout: 5000,
        headers: {
          "Content-Type": "application/json",
        },
        data: {
          email,
          password,
        },
      });

      const data = response.data;

      if (response.status < 200 || response.status >= 300) {
        throw new Error(data?.message || t("loginFailed"));
      }
      localStorage.setItem("mindset_ner_token", data.token);
      localStorage.setItem("mindset_ner_user", JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      console.error("Login error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!name || !email || !password)
      return setError(t("fillRequiredFields"));
    if (password.length < 6)
      return setError(t("passwordMinimumLength"));
    if (role === "patient" && (!age || !gender))
      return setError(t("enterPatientAgeGender"));
    try {
      setLoading(true);
      await waitForRegistrationServer();
      let patientId = null;
      if (role === "patient") {
        const r = await fetch(`${API_URL}/api/patients`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, age: Number(age), gender, language: patientLanguages[normalizeUILanguage(selectedLanguage)] }),
        });
        const d = await r.json();
        if (!r.ok)
          throw new Error(d.message || t("failedCreatePatientProfile"));
        patientId = d.patient._id;
      }
      const r = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role, patientId, ...(role === "caregiver" && { phone }) }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || t("registrationFailed"));
      localStorage.setItem("mindset_ner_token", d.token);
      localStorage.setItem("mindset_ner_user", JSON.stringify(d.user));
      setMessage(t("accountCreatedSuccessfully"));
      onLogin(d.user);
    } catch (err) {
      console.error("Registration error:", err);
      setError(err instanceof TypeError || err instanceof SyntaxError
        ? "Could not confirm registration. Try signing in before creating another account."
        : err.message);
    } finally {
      setLoading(false);
    }
  };
  const input = (type, placeholder, value, setter) => (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={(event) => setter(event.target.value)}
      required
      className="login-input"
    />
  );
  return (
    <div className="app login-page">
      <header className="auth-header">
        <WorkspaceBrand />
        <DashboardLanguageSelector language={selectedLanguage} onChange={onLanguageChange} />
      </header>
      <main className="login-shell">
        <aside
          className="login-story"
          style={{ backgroundImage: `url(${careHero})` }}
        >
          <div className="login-story-copy">
            <h2>{t("careHeroTitle")}</h2>
            <p className="story-description">
              {t("cognitiveCompanionDescription")}
            </p>
          </div>
          <div className="story-benefits">
            <div><span><WorkspaceIcon name="brain" /></span>{t("cognitiveActivities")}</div>
            <div><span><WorkspaceIcon name="calendar" /></span>{t("dailyRoutineShort")}</div>
            <div>
              <span>
                <Icon name="shield" />
              </span>
              {t("patientSafety")}
            </div>
            <div>
              <span>
                <Icon name="users" />
              </span>
              {t("caregiverConnected")}
            </div>
          </div>
        </aside>
        <section className="login-form-pane">
          <div className="auth-mode" role="group" aria-label={t("accountAccess")}>
            <button type="button" aria-pressed={!isRegistering} onClick={() => isRegistering && switchMode(false)}>{t("signIn")}</button>
            <button type="button" aria-pressed={isRegistering} onClick={() => !isRegistering && switchMode(true)}>{t("createYourAccount")}</button>
          </div>
          <div className="auth-form-content" key={isRegistering ? "register" : "sign-in"}>
            <h1>{isRegistering ? t("createYourAccount") : t("welcomeBack")}</h1>
            <p className="welcome-text">
              {isRegistering
                ? t("joinWellnessJourney")
                : t("signInContinue")}
            </p>
            <form
              className="login-form"
              onSubmit={isRegistering ? handleRegister : handleLogin}
            >
              {isRegistering && (
                <Field label={t("fullName")} icon="user">
                  {input("text", t("enterFullName"), name, setName)}
                </Field>
              )}
              <Field label={t("emailAddress")} icon="user">
                <span className="input-with-icon">
                  {input("email", t("enterEmailAddress"), email, setEmail)}
                  <Icon name="mail" />
                </span>
              </Field>
              <Field label={t("password")} icon="lock">
                <span className="input-with-icon">
                  {input(
                    showPassword ? "text" : "password",
                    t("enterPassword"),
                    password,
                    setPassword,
                  )}
                  <button
                    className="password-toggle"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={t("showOrHidePassword")}
                  >
                    <Icon name="eye" />
                  </button>
                </span>
              </Field>
              {isRegistering && (
                <div className="registration-grid">
                  <Field label={t("accountType")} icon="users">
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="login-input"
                    >
                      <option value="patient">{t("patient")}</option>
                      <option value="caregiver">{t("caregiver")}</option>
                    </select>
                  </Field>
                  {role === "caregiver" && <Field label={t("caregiverProfilePhone")} icon="user">
                    <input className="login-input" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
                  </Field>}
                  {role === "patient" && (
                    <>
                      <Field label={t("age")} icon="user">
                        {input("number", t("age"), age, setAge)}
                      </Field>
                      <Field label={t("gender")} icon="user">
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="login-input"
                        >
                          <option value="female">{t("female")}</option>
                          <option value="male">{t("male")}</option>
                          <option value="other">{t("other")}</option>
                        </select>
                      </Field>
                    </>
                  )}
                </div>
              )}
              {error && <div className="auth-error">{error}</div>}
              {message && <div className="auth-success">{message}</div>}
              <button
                type="submit"
                className="start-button login-submit"
                disabled={loading}
              >
                <Icon name="lock" />
                {loading
                  ? isRegistering
                    ? t("creatingAccount")
                    : t("signingIn")
                  : isRegistering
                    ? t("createAccount")
                    : t("signIn")}
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
export default Login;
