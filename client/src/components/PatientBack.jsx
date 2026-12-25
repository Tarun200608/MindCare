import { createContext, useContext } from "react";
import { createPortal } from "react-dom";

export const PatientBackSlot = createContext(null);

export function HeaderBack({ label, onClick, disabled }) {
  return <button type="button" className="patient-header-back" aria-label={label}
    disabled={disabled} onClick={onClick}>
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12H4m7-7-7 7 7 7"/>
    </svg>
  </button>;
}

export default function PatientBack({ children, inlineOnly, ...props }) {
  const slot = useContext(PatientBackSlot);
  if (!slot) return <button {...props}>{children}</button>;
  if (inlineOnly) return null;
  return createPortal(<HeaderBack label={slot.label} onClick={props.onClick}
    disabled={props.disabled}/>, slot.node);
}
