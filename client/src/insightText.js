const labels = {
  "heading": [
    "Today's Care Insights",
    "ఈరోజు సంరక్షణ సూచనలు",
    "आज के देखभाल सुझाव"
  ],
  "empty": [
    "More activity sessions are needed to generate meaningful insights.",
    "అర్థవంతమైన సూచనలకు మరిన్ని కార్యకలాపాలు అవసరం.",
    "उपयोगी सुझावों के लिए और गतिविधि सत्र चाहिए।"
  ],
  "why": [
    "Why this suggestion?",
    "ఈ సూచన ఎందుకు?",
    "यह सुझाव क्यों?"
  ],
  "action": [
    "Suggested action",
    "సూచించిన పని",
    "सुझाया गया कार्य"
  ],
  "add": [
    "Add to Care Plan",
    "సంరక్షణ ప్రణాళికకు జోడించండి",
    "देखभाल योजना में जोड़ें"
  ],
  "suggested": [
    "Suggested",
    "సూచించబడింది",
    "सुझाया गया"
  ],
  "added": [
    "Added to Care Plan",
    "ప్రణాళికకు జోడించారు",
    "योजना में जोड़ा गया"
  ],
  "completed": [
    "Marked complete by patient",
    "రోగి పూర్తి చేసినట్లు గుర్తించారు",
    "रोगी ने पूरा चिह्नित किया"
  ],
  "dismissed": [
    "Dismissed",
    "పక్కన పెట్టారు",
    "हटाया गया"
  ],
  "dismiss": [
    "Dismiss for today",
    "ఈరోజుకు పక్కన పెట్టండి",
    "आज के लिए हटाएँ"
  ],
  "more": [
    "View all insights ({count})",
    "అన్ని సూచనలు చూడండి ({count})",
    "सभी सुझाव देखें ({count})"
  ],
  "high": [
    "Needs attention",
    "శ్రద్ధ అవసరం",
    "ध्यान दें"
  ],
  "medium": [
    "Follow up",
    "సమీక్షించండి",
    "फिर देखें"
  ],
  "low": [
    "Routine",
    "సాధారణం",
    "नियमित"
  ],
  "previous": [
    "Previous",
    "మునుపటి",
    "पिछला"
  ],
  "recent": [
    "Recent",
    "ఇటీవలి",
    "हाल का"
  ],
  "points": [
    "{n} percentage points",
    "{n} శాతం పాయింట్లు",
    "{n} प्रतिशत अंक"
  ],
  "compare": [
    "Accuracy across {n} sessions at level {level}. Recent half starts {split}.",
    "స్థాయి {level}లో {n} సెషన్ల ఖచ్చితత్వం. ఇటీవలి సగం {split} నుంచి.",
    "स्तर {level} के {n} सत्रों की सटीकता। हाल के आधे सत्र {split} से।"
  ],
  "Declining": [
    "Accuracy fell during comparable practice.",
    "ఇలాంటి సాధనలో ఖచ్చితత్వం తగ్గింది.",
    "समान अभ्यास में सटीकता घटी।"
  ],
  "Improving": [
    "Accuracy rose during comparable practice.",
    "ఇలాంటి సాధనలో ఖచ్చితత్వం పెరిగింది.",
    "समान अभ्यास में सटीकता बढ़ी।"
  ],
  "Stable": [
    "Accuracy stayed similar across both groups.",
    "రెండు సమూహాల్లో ఖచ్చితత్వం దాదాపు ఒకేలా ఉంది.",
    "दोनों समूहों में सटीकता लगभग समान रही।"
  ],
  "difficulty": [
    "Each recent session had accuracy below 50%. Try practicing together.",
    "ప్రతి ఇటీవలి సెషన్‌లో ఖచ్చితత్వం 50% కంటే తక్కువ. కలిసి ప్రయత్నించండి.",
    "हर हाल के सत्र में सटीकता 50% से कम थी। साथ अभ्यास करें।"
  ],
  "participation": [
    "Activity engagement",
    "కార్యకలాపాల్లో పాల్గొనడం",
    "गतिविधियों में भागीदारी"
  ],
  "weeks": [
    "Sessions in consecutive 7-day periods",
    "గత రెండు వారాల సెషన్లు",
    "लगातार दो हफ़्तों के सत्र"
  ],
  "inactive": [
    "No activity was recorded in the last seven days.",
    "గత ఏడు రోజుల్లో కార్యకలాపాలు నమోదు కాలేదు.",
    "पिछले सात दिनों में कोई गतिविधि दर्ज नहीं हुई।"
  ],
  "reduced": [
    "Fewer sessions were recorded this week.",
    "ఈ వారం తక్కువ సెషన్లు నమోదయ్యాయి.",
    "इस हफ़्ते कम सत्र दर्ज हुए।"
  ],
  "active": [
    "Several sessions were recorded in the last seven days.",
    "గత ఏడు రోజుల్లో అనేక సెషన్లు నమోదయ్యాయి.",
    "पिछले सात दिनों में कई सत्र दर्ज हुए।"
  ],
  "unused": [
    "None of the {n} sessions in the past week used this available activity.",
    "గత వారం {n} సెషన్లలో ఈ అందుబాటులో ఉన్న కార్యకలాపాన్ని ఉపయోగించలేదు.",
    "पिछले हफ़्ते के {n} सत्रों में यह उपलब्ध गतिविधि नहीं की गई।"
  ],
  "missed": [
    "{missed} of {n} recorded reminders were missed. Review the timing together.",
    "నమోదైన {n}లో {missed} రిమైండర్లు తప్పిపోయాయి. కలిసి సమయం పరిశీలించండి.",
    "दर्ज {n} में से {missed} रिमाइंडर छूटे। साथ में समय देखें।"
  ],
  "better": [
    "Completion rose from {a}% to {b}% across two groups of {half} reminders.",
    "{half} చొప్పున రెండు సమూహాల్లో పూర్తి శాతం {a}% నుంచి {b}%కి పెరిగింది.",
    "{half} के दो समूहों में पूर्णता {a}% से बढ़कर {b}% हुई।"
  ],
  "support": [
    "The latest mood check-in suggests a supportive conversation.",
    "తాజా మూడ్ నమోదు ఆధారంగా ఆప్యాయంగా మాట్లాడండి.",
    "हाल की मनोदशा पर प्यार से बात करें।"
  ],
  "changed": [
    "The latest mood differs from the previous check-in.",
    "తాజా మూడ్ మునుపటి దాని కంటే భిన్నంగా ఉంది.",
    "हाल की मनोदशा पिछली बार से अलग है।"
  ],
  "talk": [
    "Talk together about how today feels and what might help.",
    "ఈ రోజు ఎలా అనిపిస్తోంది, ఏది సహాయపడుతుందో కలిసి మాట్లాడండి.",
    "आज कैसा लग रहा है और क्या मदद मिलेगी, इस पर साथ बात करें।"
  ],
  "review": [
    "Review reminder times together and choose a convenient time.",
    "కలిసి రిమైండర్లు చూసి అనుకూలమైన సమయం ఎంచుకోండి.",
    "साथ में रिमाइंडर देखकर सुविधाजनक समय चुनें।"
  ],
  "keep": [
    "Discuss which reminder times worked well and keep them.",
    "అనుకూలమైన రిమైండర్ సమయాల గురించి చర్చించి కొనసాగించండి.",
    "जो समय सही रहे उन पर बात करें और उन्हें जारी रखें।"
  ],
  "practice": [
    "Try {name} together at a comfortable pace.",
    "కలిసి నిదానంగా {name} ప్రయత్నించండి.",
    "अपनी गति से साथ मिलकर {name} आज़माएँ।"
  ],
  "family": [
    "Look at familiar photos together and say each name aloud.",
    "పరిచయమైన ఫోటోలు కలిసి చూసి పేర్లు పలకండి.",
    "परिचित तस्वीरें साथ देखें और नाम बोलें।"
  ],
  "help": [
    "Choose one familiar example and work through it together.",
    "పరిచయమైన ఉదాహరణ ఎంచుకుని కలిసి చేయండి.",
    "एक परिचित उदाहरण चुनें और साथ करें।"
  ],
  "follow": [
    "Later session at this level",
    "ఈ స్థాయిలో తదుపరి సెషన్",
    "इस स्तर पर बाद का सत्र"
  ],
  "fail": [
    "Couldn’t refresh insights. Check your connection and try again.",
    "సూచనలు రాలేదు. కనెక్షన్ చూసి మళ్లీ ప్రయత్నించండి.",
    "सुझाव नहीं मिले। कनेक्शन जाँचकर फिर कोशिश करें।"
  ],
  "retry": [
    "Retry",
    "మళ్లీ ప్రయత్నించండి",
    "फिर कोशिश करें"
  ],
  "saveError": [
    "Unable to confirm. Refresh and check the task before retrying.",
    "నిర్ధారణ కాలేదు. మళ్లీ ప్రయత్నించే ముందు పని చూడండి.",
    "पुष्टि नहीं हुई। फिर प्रयास करने से पहले कार्य जाँचें।"
  ],
  "stale": [
    "The records changed. Review the latest suggestion.",
    "రికార్డులు మారాయి. తాజా సూచన చూడండి.",
    "रिकॉर्ड बदल गए। नया सुझाव देखें।"
  ],
  "history": [
    "Previous plans",
    "మునుపటి ప్రణాళికలు",
    "पिछली योजनाएँ"
  ]
};

export function insightText(index) {
  return Object.fromEntries(Object.entries(labels).map(([key, values]) => ["insight_"+key, values[index]]));
}
