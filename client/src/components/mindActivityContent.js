const assets = import.meta.glob("../assets/mind/*.{jpg,wav}", { eager: true, import: "default" });
const routineAssets = import.meta.glob("../assets/routine/*.jpg", { eager: true, import: "default" });

export const imageFor = (name) => assets[`../assets/mind/${name}.jpg`] || routineAssets[`../assets/routine/${name}.jpg`];
export const soundFor = (name) => assets[`../assets/mind/${name}.wav`];

import recall from "../recall/words";
import { dashboardTitles, openingInstructions } from "./activityPrompts";
export const activities = {
  ...dashboardTitles,
  memory: ["Matching Pictures", "జత చిత్రాలు", "चित्र मिलाएँ", "apple"],
  attention: ["Find the Picture", "చిత్రాన్ని కనుగొనండి", "चित्र खोजें", "banana"],
  pattern: ["Match Colours", "రంగులు జత చేయండి", "रंग मिलाएँ", "colours"],
  objectRecognition: ["Everyday Objects", "రోజువారీ వస్తువులు", "रोज़मर्रा की वस्तुएँ", "cup"],
  routineRecall: ["My Daily Routine", "నా దినచర్య", "मेरी दिनचर्या", "breakfast"],
  listenAndFind: ["Listen and Find", "విని కనుగొనండి", "सुनें और खोजें", "doorbell"],
  association: ["What Goes Together?", "ఏవి జతగా ఉంటాయి?", "कौन सी चीज़ें साथ जाती हैं?", "lock"],
  rememberTogether: ["Remember Together", "కలిసి గుర్తుచేసుకుందాం", "साथ याद करें", "family"],
  findLovedOne: ["Find Your Loved One", "మీ ఆత్మీయుడిని కనుగొనండి", "अपने प्रियजन को खोजें", "guide"],
};

export { activityExplanations } from "./activityPrompts";

export const instructions = {
  ...openingInstructions,
  basket: recall.sortHelp,
  kitchen: recall.food, objects: recall.things,
  memory: ["Tap two pictures that match.", "జతగా ఉన్న రెండు చిత్రాలను తాకండి.", "दो मिलते हुए चित्र चुनें।"],
  attention: ["Look at the top picture. Find the same picture below.", "పై చిత్రాన్ని చూసి, కింద అదే చిత్రాన్ని కనుగొనండి.", "ऊपर का चित्र देखें और नीचे वैसा ही चित्र खोजें।"],
  pattern: ["Find another picture with the same colour or shape.", "అదే రంగు లేదా ఆకారం ఉన్న చిత్రాన్ని కనుగొనండి.", "उसी रंग या आकार वाला चित्र खोजें।"],
  objectRecognition: ["Listen and choose the everyday object.", "విని రోజువారీ వస్తువును ఎంచుకోండి.", "सुनें और रोज़मर्रा की वस्तु चुनें।"],
  routineRecall: ["Listen and choose a picture about daily life.", "విని దినచర్యకు సంబంధించిన చిత్రాన్ని ఎంచుకోండి.", "सुनें और दिनचर्या का चित्र चुनें।"],
  listenAndFind: ["Play a sound and tap the picture that makes it.", "శబ్దాన్ని విని దానికి సరిపోయే చిత్రాన్ని తాకండి.", "आवाज़ सुनें और उसका चित्र चुनें।"],
  association: ["Find the object that goes with the picture above.", "పై చిత్రంతో జతగా ఉండే వస్తువును కనుగొనండి.", "ऊपर के चित्र के साथ जाने वाली वस्तु खोजें।"],
  rememberTogether: ["See familiar faces and hear their names.", "తెలిసిన ముఖాలను చూసి వారి పేర్లు వినండి.", "परिचित चेहरे देखें और उनके नाम सुनें।"],
  findLovedOne: ["Listen and find a familiar face.", "విని తెలిసిన ముఖాన్ని కనుగొనండి.", "सुनें और परिचित चेहरा खोजें।"],
};

export const phrases = {
  title: ["Mind Activities", "మనసుకు వ్యాయామాలు", "मन की गतिविधियाँ"],
  welcome: ["Let's keep your mind active!", "మనసును చురుకుగా ఉంచుకుందాం!", "आइए मन को सक्रिय रखें!"],
  intro: ["Choose an activity you enjoy. Take your time.", "మీకు నచ్చిన కార్యకలాపాన్ని ఎంచుకోండి. తొందర అవసరం లేదు.", "अपनी पसंद की गतिविधि चुनें। आराम से करें।"],
  correct: ["Well done!", "బాగా చేశారు!", "बहुत अच्छा!"],
  retry: ["That's okay. Try another picture.", "పర్వాలేదు. మరొక చిత్రాన్ని ప్రయత్నించండి.", "कोई बात नहीं। दूसरा चित्र चुनकर देखें।"],
  reveal: ["Here is the answer.", "ఇదే సమాధానం.", "यह रहा जवाब।"],
  skip: ["Skip", "దాటవేయండి", "छोड़ें"],
  hint: ["Hint", "సూచన", "संकेत"],
  show: ["Show pictures", "చిత్రాలు చూపించండి", "चित्र दिखाएँ"],
  hide: ["Turn pictures over", "చిత్రాలు తిప్పండి", "चित्र पलटें"],
  find: ["Can you find {name}?", "మీరు {name}ను కనుగొనగలరా?", "क्या आप {name} खोज सकते हैं?"],
  findRelation: ["Can you find {name}, your {relationship}?", "మీ {relationship} {name}ను కనుగొనగలరా?", "क्या आप अपने {relationship}, {name} को खोज सकते हैं?"],
  matching: ["Can you find the same picture?", "అదే చిత్రాన్ని కనుగొనగలరా?", "क्या आप वैसा ही चित्र खोज सकते हैं?"],
  together: ["What goes with this {name}?", "ఈ {name}తో ఏది జతగా ఉంటుంది?", "इस {name} के साथ क्या जाता है?"],
  same: ["Find another {name}.", "మరొక {name}ను కనుగొనండి.", "एक और {name} खोजें।"],
  sound: ["Which picture makes this sound?", "ఈ శబ్దం ఏ చిత్రానికి సరిపోతుంది?", "कौन सा चित्र यह आवाज़ करता है?"],
  answer: ["Show answer", "జవాబు చూపించండి", "जवाब दिखाएँ"],
  difficulty: ["Activity difficulty", "కార్యకలాప కష్టం", "गतिविधि का स्तर"],
  easy0: ["Very easy", "చాలా సులభం", "बहुत आसान"],
  easy1: ["Easy", "సులభం", "आसान"],
  easy2: ["Moderate", "మధ్యస్థం", "मध्यम"],
  shapes: ["Match shapes", "ఆకారాలు జత చేయండి", "आकार मिलाएँ"],
  colours: ["Match colours", "రంగులు జత చేయండి", "रंग मिलाएँ"],
  listen: ["Listen", "వినండి", "सुनें"],
  audioUnavailable: ["Audio could not play. You can read the words or try the speaker again.", "ఆడియో ప్లే కాలేదు. మాటలను చదవండి లేదా స్పీకర్‌ను మళ్లీ తాకండి.", "ऑडियो नहीं चला। शब्द पढ़ें या स्पीकर फिर दबाएँ।"],
  person: ["This is {name}.", "ఇది {name}.", "ये {name} हैं।"],
  personRelation: ["This is {name}, your {relationship}.", "ఇది {name}, మీ {relationship}.", "ये {name} हैं, आपके {relationship}।"],
  familyEmpty: ["Ask your caregiver to add a familiar photograph.", "తెలిసిన వ్యక్తి ఫొటోను జోడించమని సంరక్షకుడిని అడగండి.", "परिचित व्यक्ति की तस्वीर जोड़ने के लिए देखभालकर्ता से कहें।"],
  recognitionEmpty: ["Add at least two people with distinct names to play.", "ఆడటానికి వేర్వేరు పేర్లతో కనీసం ఇద్దరు కావాలి.", "खेलने के लिए अलग नाम वाले कम से कम दो लोग चाहिए।"],
  recognitionOff: ["Your caregiver has paused this mode.", "మీ సంరక్షకుడు ఈ విధానాన్ని నిలిపారు.", "देखभालकर्ता ने यह मोड रोक दिया है।"],
  recommended: ["Recommended", "సిఫారసు", "अनुशंसित"],
  mediaEmpty: ["Ask your caregiver to add something for you here.", "ఇక్కడ మీ కోసం ఏదైనా జోడించమని సంరక్షకుడిని అడగండి.", "यहाँ कुछ जोड़ने के लिए देखभालकर्ता से कहें।"],
  photoUnavailable: ["Photograph unavailable", "ఫొటో అందుబాటులో లేదు", "तस्वीर उपलब्ध नहीं है"],
  volume: ["Volume", "ధ్వని స్థాయి", "आवाज़ का स्तर"],
  pause: ["Pause", "ఆపండి", "रोकें"],
  paused: ["Activity paused. Continue whenever you’re ready.", "కార్యకలాపం ఆగింది. సిద్ధమైనప్పుడు కొనసాగించండి.", "गतिविधि रुकी है। तैयार होने पर जारी रखें।"],
  replay: ["Play Again", "మళ్లీ ఆడండి", "फिर खेलें"],
  home: ["Back to Activities", "కార్యకలాపాలకు తిరిగి", "गतिविधियों पर लौटें"],
  savedOffline: ["Saved on this device. It will sync when you reconnect.", "ఈ పరికరంలో సేవ్ అయింది. కనెక్షన్ వచ్చినప్పుడు సింక్ అవుతుంది.", "इस डिवाइस पर सहेजा गया। जुड़ने पर सिंक होगा।"],
};

const objects = {
  apple: ["apple", "ఆపిల్", "सेब"], banana: ["banana", "అరటిపండు", "केला"], orange: ["orange", "నారింజ", "संतरा"],
  flower: ["flower", "పువ్వు", "फूल"], cup: ["cup", "కప్పు", "कप"], saucer: ["saucer", "చిన్న పళ్లెం", "तश्तरी"],
  toothbrush: ["toothbrush", "టూత్‌బ్రష్", "टूथब्रश"], toothpaste: ["toothpaste", "టూత్‌పేస్ట్", "टूथपेस्ट"],
  lock: ["lock", "తాళం", "ताला"], key: ["key", "తాళంచెవి", "चाबी"], shoe: ["shoe", "బూటు", "जूता"],
  sock: ["sock", "సాక్స్", "मोज़ा"], telephone: ["telephone", "టెలిఫోన్", "टेलीफ़ोन"],
  doorbell: ["doorbell", "తలుపు గంట", "दरवाज़े की घंटी"], tap: ["water tap", "నీటి కుళాయి", "पानी का नल"],
  red: ["red ball", "ఎరుపు బంతి", "लाल गेंद"], blue: ["blue ball", "నీలం బంతి", "नीली गेंद"],
  yellow: ["yellow ball", "పసుపు బంతి", "पीली गेंद"], circle: ["circle", "వృత్తం", "गोला"],
  square: ["square", "చతురస్రం", "वर्ग"], triangle: ["triangle", "త్రిభుజం", "त्रिकोण"],
};

export {localized} from "../recall/localized";
import {localized} from "../recall/localized";
export const mindText = (key, language, params = {}) => localized(phrases[key], language).replace(/\{(\w+)\}/g, (_, token) => params[token] ?? "");
export const objectName = (key, language) => localized(objects[key], language);

export function shuffle(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
