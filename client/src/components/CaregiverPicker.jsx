import { createPortal } from "react-dom";
import { pick } from "../safety/words";
import PatientAvatar from "./PatientAvatar";

export default function CaregiverPicker({slot, patient, patients, language, disabled, onChange}) {
  const picker = <label className="workspace-patient-picker">
    <PatientAvatar className="admin-portrait" patientId={patient._id} name={patient.name}
      photoUpdatedAt={patient.profilePhotoUpdatedAt}/>
    <span>{pick(language, "Managing patient", "రోగి", "मरीज़")}</span>
    <select value={patient._id} disabled={disabled} onChange={event => onChange(event.target.value)}>
      {patients.map(entry => <option key={entry._id} value={entry._id}>
        {entry.name}{patients.length > 1 && entry.patientCode ? " · " + entry.patientCode : ""}
      </option>)}
    </select>
  </label>;
  return slot ? createPortal(picker, slot) : picker;
}
