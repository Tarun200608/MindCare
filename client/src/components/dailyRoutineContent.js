import {rows} from "../recall/catalog.js";

export const routineText=Object.fromEntries(rows(`
choose|Choose a routine by tapping a picture.|ఒక చిత్రాన్ని నొక్కి దినచర్యను ఎంచుకోండి.|तस्वीर दबाकर दिनचर्या चुनें।
order|Tap the pictures in order.|చిత్రాలను వరుసగా నొక్కండి.|चित्रों को क्रम से दबाएँ।
remember|Which picture comes first? Tap the pictures in order.|మొదటి చిత్రం ఏది? చిత్రాలను వరుసగా నొక్కండి.|पहला चित्र कौन सा है? चित्रों को क्रम से दबाएँ।
next|Very good! Tap the next picture.|చాలా బాగుంది! తరువాతి చిత్రాన్ని నొక్కండి.|बहुत बढ़िया! अब अगला चित्र दबाएँ।
done|Wonderful! You completed the activity.|అద్భుతం! మీరు ఈ కార్యకలాపాన్ని పూర్తి చేశారు.|बहुत बढ़िया! आपने यह गतिविधि पूरी कर ली है।
guidedRoutine|Guided practice|సహాయంతో సాధన|मार्गदर्शन के साथ अभ्यास
sequenceRoutine|Remember the order|వరుసను గుర్తు చేసుకోండి|क्रम याद करें
extendedRoutine|Extended routine|మరిన్ని దశలు|लंबी दिनचर्या
steps|Steps completed|పూర్తయిన దశలు|पूरे किए गए चरण
independent|Without hints|సూచనలు లేకుండా|बिना संकेत
assisted|With hints|సూచనలతో|संकेत के साथ
home|Back to Home|ముఖ్య పేజీకి వెళ్ళండి|मुख्य पृष्ठ पर जाएँ
practice|Picture practice only|చిత్రాలతో సాధన మాత్రమే|केवल चित्रों का अभ्यास`).map(([k,...v])=>[k,v]));
export const periods=rows(`
Morning Routine|ఉదయం దినచర్య|सुबह की दिनचर्या
Afternoon Routine|మధ్యాహ్నం దినచర్య|दोपहर की दिनचर्या
Evening Routine|సాయంత్రం దినచర్య|शाम की दिनचर्या
Night Routine|రాత్రి దినచర్య|रात की दिनचर्या`);
export const steps=rows(`
Wake up|నిద్ర లేవడం|जागना
Brush teeth|పళ్ళు తోముకోవడం|दाँत साफ़ करना
Wash face|ముఖం కడుక్కోవడం|चेहरा धोना
Have breakfast|అల్పాహారం తినడం|नाश्ता करना
Water plants|మొక్కలకు నీళ్లు పోయడం|पौधों को पानी देना
Have lunch|మధ్యాహ్న భోజనం చేయడం|दोपहर का खाना खाना
Drink water|నీళ్లు తాగడం|पानी पीना
Rest for a while|కాసేపు విశ్రాంతి తీసుకోవడం|थोड़ा आराम करना
Have evening tea|సాయంత్రం టీ తాగడం|शाम की चाय पीना
Read the newspaper|వార్తాపత్రిక చదవడం|अख़बार पढ़ना
Spend time with family|కుటుంబంతో సమయం గడపడం|परिवार के साथ समय बिताना
Have dinner|రాత్రి భోజనం చేయడం|रात का खाना खाना
Go to bed|నిద్రపోవడం|सोने जाना
Comb hair|జుట్టు దువ్వుకోవడం|बाल सँवारना
Listen to music|సంగీతం వినడం|संगीत सुनना`);
export const covers=[0,5,8,12];
export const modes=["guidedRoutine","sequenceRoutine","extendedRoutine"];

export function cue(id,kind){
  const [en,te,hi]=steps[id];
  const tap=["Tap the picture for this step. "+en+".",te+". ఈ చిత్రాన్ని నొక్కండి.",hi+"। यह चित्र दबाएँ।"];
  if(kind==="hint")return tap;
  return tap.map((text,i)=>routineText[kind][i]+" "+text);
}
const short=[[0,1,3],[5,6,7],[8,9,10],[11,1,12]];
const long=[[0,1,2,3,4],[5,6,9,7],[8,9,14,10],[11,2,1,12]];
const patterns=[/wake|నిద్ర లేవ|जाग/,/brush|తోము|दाँत/,/wash face|ముఖం|चेहरा/,/breakfast|అల్పాహారం|नाश्ता/,/water plants|మొక్క|पौध/,/lunch|మధ్యాహ్న భోజనం|दोपहर का खाना/,/drink water|నీళ్లు తాగ|पानी पी/,/rest|విశ్రాంతి|आराम/,/tea\b|టీ తాగ|चाय/,/read|చదవ|पढ़/,/family|కుటుంబ|परिवार/,/dinner|రాత్రి భోజనం|रात का खाना/,/sleep|bedtime|నిద్రపో|सोने/,/comb|దువ్వ|कंघी/,/music|సంగీతం|संगीत/];
export function makeRoutine(period,level,reminders=[],routineSteps){
  const base=(level===3?long:short)[period];
  const preferred=[];
  for(const r of reminders){
    if(!r.active||!["activity","hydration"].includes(r.type))continue;
    const hour=Number(r.scheduledTime?.split(":")[0]);
    if(!Number.isFinite(hour)||(hour<12?0:hour<16?1:hour<20?2:3)!==period)continue;
    const id=r.type==="hydration"?6:patterns.findIndex(re=>re.test(String(r.title).toLowerCase()));
    if(id>=0)preferred.push(id);
  }
  const order=[...new Set([...preferred,...base])].slice(0,base.length);
  const custom=routineSteps?.[period];
  const sequence=custom?.length===base.length ? [...custom]
    : [...new Set([...long[period],...order])].filter(id=>order.includes(id));
  const shown=[...sequence];
  if(level>1){
    for(let i=shown.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [shown[i],shown[j]]=[shown[j],shown[i]];
    }
    if(shown.every((id,i)=>id===sequence[i]))shown.reverse();
  }
  return {period,level,sequence,shown};
}
