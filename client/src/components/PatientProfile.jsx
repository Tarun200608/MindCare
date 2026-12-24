import { useEffect, useRef, useState } from "react";
import {pick} from "../safety/words";
import { API_URL } from "../api";
import { getUIText } from "../uiTranslations";
import PatientAvatar from "./PatientAvatar";
import { WorkspaceIcon } from "./WorkspaceShell";

function PatientProfile({ onProfileSaved, manageButton, onBack, onPhotoUpdated, onCaregiverPhoneUpdated, language = "en-IN" }) {
  const t = (key) => getUIText(language, key);
  const genderLabel = (value) => {
    const key = String(value || "").toLowerCase();
    return ["female", "male", "other"].includes(key) ? t(key) : value;
  };

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInput = useRef(null);
  const photoUpload = useRef(null);

  const [form, setForm] = useState({
    name: "",
    age: "",
    gender: "female",
    language: "English",
    caregiverName: "",
    caregiverPhone: "",
  });

  const storedUser = JSON.parse(
    localStorage.getItem("mindset_ner_user"),
  );

  const patientId = storedUser?.patientId;
  const token = localStorage.getItem("mindset_ner_token");

  const loadPatient = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/api/patients/${patientId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || t("failedToLoadProfile"),
        );
      }

      setPatient(data.patient);
      onCaregiverPhoneUpdated?.(data.patient.caregiverPhone || data.patient.connectedCaregiverPhone);

      setForm({
        name: data.patient.name || "",
        age: data.patient.age || "",
        gender: data.patient.gender || "female",
        language: ["English", "Telugu", "Hindi"].includes(data.patient.language) ? data.patient.language : "English",
        caregiverName: data.patient.caregiverName || "",
        caregiverPhone: data.patient.caregiverPhone || "",
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (patientId && token) {
      loadPatient();
    } else {
      setError(t("patientAccountInformationMissing"));
      setLoading(false);
    }
  }, []);

  useEffect(() => () => photoUpload.current?.abort(), []);

  const updatePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || photoUpload.current) return;
    setMessage("");
    setError("");
    if (file.size > 5 * 1024 * 1024) {
      setError(t("profilePhotoFileHint"));
      return;
    }

    const controller = new AbortController();
    photoUpload.current = controller;
    setUploadingPhoto(true);
    try {
      const body = new FormData();
      body.append("photo", file);
      const response = await fetch(`${API_URL}/api/patients/${patientId}/profile-photo`, {
        method: "PUT", headers: { Authorization: `Bearer ${token}` }, body, signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("failedToUpdateProfile"));
      if (controller.signal.aborted) return;
      setPatient((current) => ({ ...current, profilePhotoUpdatedAt: data.profilePhotoUpdatedAt }));
      onPhotoUpdated?.(data.profilePhotoUpdatedAt);
      setMessage(t("profilePhotoUpdated"));
    } catch (error) {
      if (!controller.signal.aborted) setError(error.message || t("failedToUpdateProfile"));
    } finally {
      photoUpload.current = null;
      if (!controller.signal.aborted) setUploadingPhoto(false);
    }
  };

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const updateProfile = async (event) => {
    event.preventDefault();
    const phone = form.caregiverPhone.replace(/[\s().-]/g, "");
    if (phone && !/^\+?\d{7,15}$/.test(phone)) {
      setError(pick(language, "Enter an emergency phone number with 7 to 15 digits.", "7 నుండి 15 అంకెల ఫోన్ నంబర్ ఇవ్వండి.", "7 से 15 अंकों का फ़ोन नंबर दर्ज करें।"));
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/patients/${patientId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...form,
            caregiverPhone: phone,
            age: Number(form.age),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || t("failedToUpdateProfile"),
        );
      }

      setPatient((current) => ({ ...current, ...data.patient }));
      onCaregiverPhoneUpdated?.(data.patient.caregiverPhone || patient.connectedCaregiverPhone);
      onProfileSaved?.(data.patient.name);
      setEditing(false);
      setMessage(t("profileUpdatedSuccessfully"));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        {t("loadingProfile")}
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="dashboard-container">
        <p className="error-message">
          {error || t("patientProfileNotFound")}
        </p>

        <button
          className="reminder-back-button"
          onClick={onBack}
        >
          ← {t("back")}
        </button>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <header className="patient-section-bar">
        <h1>{t("profile")}</h1>
        <button type="button" onClick={onBack}>← {t("back")}</button>
      </header>
      {!editing && manageButton}
      <p className="patient-intro">{t("viewProfile")}</p>

      {message && (
        <div className="success-message" role="status">
          {message}
        </div>
      )}

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {!editing ? (
        <>
          <div className="profile-hero-card">
            <PatientAvatar className="profile-avatar" patientId={patientId} name={patient.name} photoUpdatedAt={patient.profilePhotoUpdatedAt} />

            <div>
              <p className="eyebrow">{t("patient")}</p>

              <h2>{patient.name}</h2>

              <p>
                {patient.age} {t("yearsOld")} •{" "}
                {genderLabel(patient.gender)}
              </p>
              <div className="patient-profile-photo-tools">
                <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={updatePhoto} />
                <button type="button" className="workspace-outline" disabled={uploadingPhoto} onClick={() => photoInput.current?.click()}>
                  <WorkspaceIcon name="camera" size={19} />{t(uploadingPhoto ? "saving" : patient.profilePhotoUpdatedAt ? "changeProfilePhoto" : "uploadProfilePhoto")}
                </button>
                <small>{t("profilePhotoFileHint")}</small>
              </div>
            </div>
          </div>

          <div className="profile-grid">
            <div className="profile-info-card">
              <span>🎂</span>
              <p className="eyebrow">{t("age")}</p>
              <h3>{patient.age} {t("years")}</h3>
            </div>

            <div className="profile-info-card">
              <span>⚧</span>
              <p className="eyebrow">{t("gender")}</p>
              <h3>{genderLabel(patient.gender)}</h3>
            </div>

            <div className="profile-info-card">
              <span>🌐</span>
              <p className="eyebrow">{t("language")}</p>
              <h3>{patient.language}</h3>
            </div>

            <div className="profile-info-card">
              <span>🧠</span>
              <p className="eyebrow">
                {t("cognitiveLevel")}
              </p>
              <h3>
                {t("level")} {patient.difficultyLevel}
              </h3>
            </div>
          </div>

          <div className="profile-caregiver-card">
            <p className="eyebrow">
              {!patient.connectedCaregiverName && language==="en-IN" ? "Emergency contact" : t("caregiverInformation")}
            </p>

            <h2>{patient.connectedCaregiverName || patient.caregiverName || t("notProvided")}</h2>

            <p>
              📞{" "}
              {patient.connectedCaregiverPhone || patient.caregiverPhone ||
                t("phoneNumberNotProvided")}
            </p>
          </div>

          {patient.connectedCaregiverName && patient.caregiverPhone &&
            <div className="profile-caregiver-card">
              <h2>{patient.caregiverName || t("caregiverName")}</h2>
              <p>{patient.caregiverPhone}</p>
            </div>}
          <div className="profile-status-card">
            <div>
              <p className="eyebrow">{t("accountStatus")}</p>

              <h2>
                {patient.isActive
                  ? `🟢 ${t("active")}`
                  : `🔴 ${t("inactive")}`}
              </h2>
            </div>

            <button
              className="start-button"
              onClick={() => {
                setMessage("");
                setError("");
                setEditing(true);
              }}
            >
              {t("editProfile")}
            </button>
          </div>
        </>
      ) : (
        <div className="profile-edit-card">
          <p className="eyebrow">{t("editProfile")}</p>

          <h2>{t("updatePatientInformation")}</h2>

          <form onSubmit={updateProfile}>
            <label>
              {t("name")}
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              {t("age")}
              <input
                type="number"
                name="age"
                min="1"
                max="120"
                value={form.age}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              {t("gender")}
              <select
                name="gender"
                value={form.gender}
                onChange={handleChange}
              >
                <option value="female">{t("female")}</option>
                <option value="male">{t("male")}</option>
                <option value="other">{t("other")}</option>
              </select>
            </label>

            <label>
              {t("language")}
              <select
                name="language"
                value={form.language}
                onChange={handleChange}
              >
                <option>English</option>
                <option>Telugu</option>
                <option>Hindi</option>
              </select>
            </label>

            <label>
              {pick(language,"Emergency contact name","అత్యవసర పరిచయం పేరు","आपात संपर्क का नाम")}
              <input
                name="caregiverName"
                value={form.caregiverName}
                onChange={handleChange}
              />
            </label>

            <label>
              {pick(language,"Emergency contact phone","అత్యవసర ఫోన్ నంబర్","आपात संपर्क का फ़ोन")}
              <input
                name="caregiverPhone"
                type="tel"
                value={form.caregiverPhone}
                onChange={handleChange}
              />
            </label>

            <div className="profile-actions">
              <button
                type="submit"
                className="start-button"
              >
                {t("saveChanges")}
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={() => setEditing(false)}
              >
                {t("cancel")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default PatientProfile;
