import {localized} from "./localized.js";
import {rows} from "./catalog.js";
const words=Object.fromEntries(rows(`
kitchen|My Kitchen|నా వంటగది|मेरी रसोई
objects|Everyday Objects|రోజువారీ వస్తువులు|रोज़मर्रा की वस्तुएँ
food|Remember familiar recipes through pictures and voice.|చిత్రాలు, మాటలతో తెలిసిన వంటలను గుర్తు చేసుకోండి.|तस्वीरों और आवाज़ से परिचित व्यंजन याद करें।
things|Recognise everyday objects and remember their uses.|రోజువారీ వస్తువులను, వాటి ఉపయోగాలను గుర్తించండి.|रोज़मर्रा की चीज़ें और उनके उपयोग पहचानें।
safe|Pictures only. Cook only with a caregiver present.|ఇవి చిత్రాలు మాత్రమే. సంరక్షకులు ఉన్నప్పుడే వంట చేయండి.|ये सिर्फ़ तस्वीरें हैं। देखभाल करने वाले के साथ ही खाना बनाएँ।
choose|Tap a recipe picture.|వంటకం బొమ్మను తాకండి.|व्यंजन की तस्वीर छुएँ।
kitchenLearn|Learn a Recipe|వంటకం నేర్చుకుందాం|व्यंजन बनाना सीखें
kitchenRecall|Remember the Steps|వంట చేసే పద్ధతిని గుర్తుచేసుకుందాం|बनाने के चरण याद करें
objectsLearn|Learn and Recognise|చూసి గుర్తిద్దాం|सीखें और पहचानें
objectsFind|Find the Object|వస్తువును గుర్తించండి|वस्तु पहचानें
kModes|Tap the book to hear each step. Tap the pointing hand to choose the next picture.|ప్రతి దశ వినడానికి పుస్తకాన్ని తాకండి. తరువాతి బొమ్మ ఎంచుకోవడానికి చేతిని తాకండి.|हर चरण सुनने के लिए किताब छुएँ। अगली तस्वीर चुनने के लिए हाथ छुएँ।
oModes|Tap the comb to hear names and uses. Tap the magnifying glass to find objects.|పేరు, ఉపయోగం వినడానికి దువ్వెన తాకండి. వస్తువులు వెతకడానికి భూతద్దం తాకండి.|नाम और काम सुनने के लिए कंघी छुएँ। चीज़ें खोजने के लिए आतिशी शीशा छुएँ।
first|Which picture comes first?|మొదటి బొమ్మ ఏది?|पहली तस्वीर कौन सी है?
after|Which picture comes next?|దీని తర్వాత ఏం చేయాలి?|अगली तस्वीर कौन सी है?
find|Can you find this? |ఈ బొమ్మను చూపించండి. |इसे पहचानें। 
use|What do we use for this? |ఏ వస్తువును వాడతాం? |किस चीज़ का इस्तेमाल करते हैं? 
good|Wonderful!|చాలా బాగుంది!|बहुत बढ़िया!
again|That's okay. Take your time and try again.|పరవాలేదు. నెమ్మదిగా మళ్ళీ ప్రయత్నించండి.|कोई बात नहीं। आराम से फिर कोशिश करें।
hint|Show hint|సూచన చూపండి|संकेत दिखाएँ
skip|Skip|దాటవేయండి|छोड़ें
next|Next|తదుపరి|आगे
prev|Previous|వెనుకకు|पीछे
exit|Exit|బయటకు|बाहर जाएँ
repeat|Listen again|మళ్ళీ వినండి|फिर से सुनें
start|Start|ప్రారంభించండి|शुरू करें
voice|Voice guidance|మాటల సహాయం|आवाज़
done|Well done! You completed today’s activity.|భలే చేశారు! ఈ రోజు కార్యక్రమం పూర్తి చేశారు.|शाबाश! आपने आज की गतिविधि पूरी की।
play|Play again|మళ్ళీ ఆడండి|फिर खेलें
back|Back to Mind Activities|మనసు ఆటలకు తిరిగి|गतिविधियों पर वापस
empty|No pictures available. Ask your caregiver to add some.|బొమ్మలు లేవు. సంరక్షకులను అడగండి.|तस्वीरें उपलब्ध नहीं हैं। देखभाल करने वाले से पूछें।
few|More pictures are needed for this mode.|ఇంకా చిత్రాలు కావాలి.|और तस्वीरें चाहिए।
loading|Loading…|వేచి ఉండండి…|प्रतीक्षा करें…
error|Could not load. Please retry.|రాలేదు. మళ్ళీ ప్రయత్నించండి.|लोड नहीं हुआ। फिर कोशिश करें।
saveError|Could not save. Please retry.|భద్రపరచలేకపోయాము. మళ్ళీ ప్రయత్నించండి.|सहेज नहीं पाए। फिर कोशिश करें।
retry|Retry|మళ్ళీ ప్రయత్నించండి|फिर कोशिश करें
soundError|Audio unavailable. Tap Listen again.|శబ్దం రాలేదు. మళ్ళీ వినండి నొక్కండి.|आवाज़ नहीं आई। फिर से सुनें दबाएँ।
add|Add|జోడించండి|जोड़ें
edit|Edit|మార్చండి|बदलें
remove|Remove?|తొలగించాలా?|हटाएँ?
save|Save|భద్రపరచండి|सहेजें
preview|Preview|ముందుగా చూడండి|पूर्वावलोकन
enabled|Enabled|అందుబాటులో|सक्रिय
step|Step|దశ|चरण
name|Name|పేరు|नाम
purpose|Use|ఉపయోగం|उपयोग
photo|Photo|చిత్రం|फ़ोटो
audio|Optional narration|ఐచ్ఛిక స్వరం|वैकल्पिक आवाज़
category|Category|వర్గం|श्रेणी
limits|JPEG, PNG, WebP or audio. 3 MB per file, 12 MB total.|చిత్రం లేదా ఆడియో. ఒక్కో ఫైలు 3 MB, మొత్తం 12 MB.|फ़ोटो या आवाज़। हर फ़ाइल 3 MB, कुल 12 MB।
up|Move up|పైకి|ऊपर
down|Move down|కిందకి|नीचे
viewed|Pictures viewed|చూసిన చిత్రాలు|देखी गई तस्वीरें
attempts|Attempts|ప్రయత్నాలు|प्रयास`).map(([k,...v])=>[k,v]));
import {labels} from "./basketCatalog.js";
Object.assign(words,labels);
export const word=(key,language)=>localized(words[key],language);
export default words;
import {routineText} from "../components/dailyRoutineContent.js";
export function detail(row,language){
  if(row.gameType==="routineRecall"&&row.totalSteps){
    const r=k=>localized(routineText[k],language);
    return [r("practice"),localized(row.topic,language),r(row.mode),row.difficulty>1?r(row.hints?"assisted":"independent"):"",
      r("steps")+" "+row.stepsCompleted+"/"+row.totalSteps].filter(Boolean).join(" / ");
  }
  if(!row.sessionId || !row.topic)return "";
  const t=k=>word(k,language);
  return [t(row.mode),localized(row.topic,language),row.language,
    row.totalQuestions?t("attempts")+" "+row.attempts:t("viewed")+" "+row.stepsViewed].join(" · ");
}
