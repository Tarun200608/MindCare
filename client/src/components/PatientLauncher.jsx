const illustrations = {
  activities: <>
    <path fill="#ff9a99" stroke="#89283b" d="M23 73Q1 62 17 43Q14 28 31 25Q39 7 53 14Q67 3 76 17Q94 16 96 34Q110 45 98 58Q100 71 79 71Q66 85 47 80Q27 91 23 73Z"/>
    <path stroke="#ec626b" d="M31 25q10-3 14 5M53 14l4 9M23 73q7-9 14-4M76 17l-5 5"/>
    <path stroke="#49202c" d="M40 43q3-11 11-4M68 38q4-10 11-3M55 49q6 6 13-2"/>
    <path stroke="#fa6565" strokeWidth="6" d="M28 51h5M83 46h5"/>
    <path fill="#14b7a6" d="M81 74h11a6 6 0 1 1 10 0h10v21H78Z"/>
    <path fill="#ffbb10" stroke="#89283b" d="M64 61l10-2a6 6 0 1 0 11-2l9-2 2 10a6 6 0 1 1 2 11l2 8-27 7Z"/>
  </>,
  reminders: <>
    <circle cx="56" cy="14" r="7"/>
    <circle fill="#008874" cx="52" cy="78" r="10"/>
    <path fill="#13baa4" d="M16 68Q27 58 27 42C30 4 85 6 84 44Q83 60 93 69Q95 78 83 78H24Q10 77 16 68Z"/>
    <path stroke="white" d="M36 39q2-11 14-15"/>
    <circle cx="84" cy="70" r="24" fill="white" stroke="#ffaa00" strokeWidth="6"/>
    <path d="M84 57v14l11-5"/>
  </>,
  notes: <>
    <path stroke="#66caa7" d="M6 49v7M14 42v20M23 36v32M31 43v18M89 42v20M97 36v32M106 42v20M114 49v7"/>
    <rect x="45" y="12" width="30" height="55" rx="15" fill="#12af97"/>
    <path stroke="white" d="M51 29q0-9 8-10"/>
    <path d="M37 44v10a23 23 0 0 0 46 0V44M60 78v14M45 92h30"/>
  </>,
  directions: <>
    <path fill="#fff4d8" stroke="#a34d12" d="M22 87V45L60 14l38 31v42Z"/>
    <path stroke="#eb7405" strokeWidth="10" d="M15 48 60 12l45 36"/>
    <path stroke="#9e4510" fill="#bb560b" d="M35 87V57h18v30Z"/>
    <path fill="#77d9e4" stroke="#048891" d="M62 49h18v18H62Z"/>
    <path stroke="#529914" strokeWidth="6" d="M6 88h108"/>
    <path stroke="white" fill="#ef2536" d="M97 92Q63 51 97 47Q131 51 97 92Z"/>
    <circle cx="97" cy="63" r="6" stroke="white" fill="white"/>
  </>
};

function Shortcut({id, label, onSelect}) {
  return <button className="launch-tile" onClick={onSelect}>
    <svg viewBox="0 0 120 100" aria-hidden="true" stroke="#00544b" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" fill="none">
      {illustrations[id]}
      {id !== "directions" && <path stroke="#ffa700" d="M87 11l3-8M95 16l6-6M101 23l7-2"/>}
    </svg>
    <span>{label}</span>
  </button>;
}

export default function PatientLauncher({items, emergency, phone}) {
  const shortcut = id => <Shortcut {...items.find(item => item.id === id)}/>;
  return <main className="patient-launcher">
    {shortcut("activities")}
    {shortcut("reminders")}
    <button className="launch-call" onClick={() => {
      if (!phone) return emergency.onSetup();
      if (window.confirm(`${emergency.confirm} ${phone}`)) window.location.href = `tel:${phone}`;
    }}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M2 6Q2 4 5 2Q6 1 7 2L10 6Q11 7 8 10Q10 14 14 16Q17 13 18 14L22 17Q23 18 22 19Q20 23 17 22Q5 18 2 6Z"/>
        <path d="M15 2Q21 3 22 9M15 6Q18 6 18 9" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6"/>
      </svg>
      {emergency.shortTitle}
    </button>
    {shortcut("notes")}
    <Shortcut id="directions" label={emergency.homeLabel} onSelect={emergency.onHome}/>
  </main>;
}
