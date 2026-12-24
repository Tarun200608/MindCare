import { useEffect, useState } from "react";
import { API_URL } from "../api";
import { getUIText } from "../uiTranslations";

export default function CaregiverProfile({ language, onSave }) {
  const t = (key) => getUIText(language, key);
  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const endpoint = `${API_URL}/api/auth/me`;

  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem("mindset_ner_token");
    fetch(endpoint, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error();
      const { user } = await response.json();
      if (!controller.signal.aborted) {
        setProfile({ name: user.name, email: user.email, phone: user.phone || "" });
      }
    }).catch(() => {
      if (!controller.signal.aborted) setError("failedToLoadProfile");
    });
    return () => controller.abort();
  }, [endpoint]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");
    const token = localStorage.getItem("mindset_ner_token");
    try {
      const response = await fetch(endpoint, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "failedToUpdateProfile");
        return;
      }
      const { name, email, phone } = data.user;
      setProfile({ name, email, phone });
      setSaved(true);
      if (localStorage.getItem("mindset_ner_token") === token) onSave({ name, email });
    } catch {
      setError("failedToUpdateProfile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="caregiver-profile">
      <header className="manage-title">
        <h1>{t("profile")}</h1>
      </header>
      {error && <p role="alert">{t(error)}</p>}
      {!profile && !error && <p role="status">{t("loadingProfile")}</p>}
      {profile && (
        <form className="caregiver-profile-form" onSubmit={save}>
          <h2>{t("caregiverProfileAccount")}</h2>
          <fieldset disabled={saving}>
            {[
              ["name", "fullName", "text", "name"],
              ["email", "emailAddress", "email", "email"],
              ["phone", "caregiverProfilePhone", "tel", "tel"],
            ].map(([field, label, type, autoComplete]) => (
              <label key={field}>
                {t(label)}
                <input type={type} autoComplete={autoComplete} value={profile[field]} required={field !== "phone"}
                  onChange={(event) => {
                    setSaved(false);
                    setProfile({ ...profile, [field]: event.target.value });
                  }} />
              </label>
            ))}
            <button className="workspace-primary" type="submit">{t(saving ? "saving" : "saveChanges")}</button>
          </fieldset>
          {saved && <p role="status">{t("profileUpdatedSuccessfully")}</p>}
        </form>
      )}
    </section>
  );
}
