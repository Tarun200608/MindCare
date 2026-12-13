import {rows,catalog} from "./catalog.js";
export const labels=Object.fromEntries(rows(`
basket|Sort the Basket|వస్తువులను బుట్టల్లో వేద్దాం|सही टोकरी में रखें
sortHelp|Sort familiar items into the correct baskets.|తెలిసిన వస్తువులను సరైన బుట్టల్లో పెట్టండి.|जानी पहचानी चीज़ों को सही टोकरी में रखें।
intro|Choose a pair of pictures. Then tap the basket where each item belongs.|రెండు బొమ్మలున్న ఒక కార్డును ఎంచుకోండి. ఆ తర్వాత వస్తువుకు సరిపోయే బుట్టను తాకండి.|तस्वीरों की एक जोड़ी चुनें। फिर हर चीज़ के लिए सही टोकरी छुएँ।
put|Put here|ఇక్కడ పెట్టండి|यहाँ रखें
tryOther|That’s okay. Let’s try another basket.|పర్వాలేదు. ఇంకొక బుట్టలో పెట్టి చూద్దాం.|कोई बात नहीं। दूसरी टोकरी में रखकर देखें।
another|Choose another category|మరో వర్గం ఎంచుకోండి|दूसरी श्रेणी चुनें
sorted|Well done! You sorted the items successfully.|చాలా బాగుంది! వస్తువులను సరైన బుట్టల్లో పెట్టారు.|शाबाश! आपने चीज़ें सही टोकरियों में रखीं।
helped|Well done! Thank you for practising today.|చాలా బాగుంది! ఈ రోజు చక్కగా ప్రయత్నించారు.|शाबाश! आज आपने अच्छा अभ्यास किया।
count|Items per session|ఒక్క ఆటలో వస్తువులు|हर बार चीज़ों की संख्या
auto|Use difficulty default|స్థాయిని బట్టి|स्तर के अनुसार
off|This activity is turned off.|ఈ ఆట ప్రస్తుతం అందుబాటులో లేదు.|यह गतिविधि अभी बंद है।
return|Back|వెనుకకు|वापस
home|Home|హోమ్|होम`).map(([k,...v])=>[k,v]));
export const groups=rows(`
Fruits|పండ్లు|फल
Vegetables|కూరగాయలు|सब्ज़ियाँ
Kitchen Items|వంటగది వస్తువులు|रसोई के बर्तन
Clothes|బట్టలు|कपड़े
Animals|జంతువులు|जानवर
Birds|పక్షులు|पक्षी
Personal Care|వ్యక్తిగత సంరక్షణ వస్తువులు|निजी देखभाल का सामान
Food|ఆహారం|खाना`);
export const pairs=[0,2,4,6].map(i=>groups[i].map((v,j)=>v+[" and "," మరియు "," और "][j]+groups[i+1][j]));
const extra=rows(`
Mango|మామిడిపండు|आम
Orange|నారింజ|संतरा
Grapes|ద్రాక్ష|अंगूर
Papaya|బొప్పాయి|पपीता
Guava|జామపండు|अमरूद
Watermelon|పుచ్చకాయ|तरबूज़
Carrot|క్యారెట్|गाजर
Brinjal|వంకాయ|बैंगन
Potato|బంగాళదుంప|आलू
Onion|ఉల్లిపాయ|प्याज़
Cabbage|క్యాబేజీ|पत्तागोभी
Cauliflower|కాలీఫ్లవర్|फूलगोभी
Lady’s finger|బెండకాయ|भिंडी
Radish|ముల్లంగి|मूली
Cooking pot|వంట పాత్ర|पतीला
Saree|చీర|साड़ी
Trousers|ప్యాంటు|पतलून
Socks|సాక్సులు|मोज़े
Sweater|స్వెటర్|स्वेटर
Cow|ఆవు|गाय
Dog|కుక్క|कुत्ता
Cat|పిల్లి|बिल्ली
Goat|మేక|बकरी
Elephant|ఏనుగు|हाथी
Parrot|చిలుక|तोता
Pigeon|పావురం|कबूतर
Sparrow|పిచ్చుక|गौरैया
Crow|కాకి|कौआ
Peacock|నెమలి|मोर
Bread|రొట్టె|ब्रेड`).map((name,i)=>({name,picture:i<16?"produce:"+i:"wild:"+(i-16)}));
export const defaults=[[0,"20","21",1,2,3,4,5],[6,7,8,9,10,11,12,13],["5","6","4","7",14],["12",15,16,17,18],[19,20,21,22,23],[24,25,26,27,28],["0","1","2","3"],[29,"22","20","idli"]].flatMap((list,category)=>list.map((key,i)=>{
  const {name,picture}=typeof key==="number"?extra[key]:catalog[key==="idli"?7:8+Number(key)];
  return {id:"sort"+category+"-"+i,name,picture,category,kind:"basket"};
}));
export const settings={enabled:true,pairs:[0,1,2,3],count:0};
export function phrases(item){
  const [en,te,hi]=item.name,[a,b,c]=groups[item.category];
  return {
    question:["Which basket should we put this in? "+en+".",te+" ఏ బుట్టలో పెట్టాలి?",hi+" को किस टोकरी में रखें?"],
    hint:["Choose the basket marked "+a+".",b+" బుట్టను తాకండి.",c+" की टोकरी छुएँ।"],
    yes:["Very good! "+en+" goes in this basket. "+a+".","చాలా బాగుంది! "+te+". సరైన బుట్ట, "+b+".","बहुत बढ़िया! "+hi+" की सही टोकरी है, "+c+"।"]
  };
}
function shuffle(items){
  const out=[...items];
  for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
}
export function round(data,pair,selected){
  const config=data.basket||settings,level=data.difficulty||1;
  const bins=[pair*2,pair*2+1];
  // Never combine food with fruit or vegetables.
  const third=[2,4,2,2][pair];
  if(level===3&&config.pairs.includes(third/2))bins.push(third);
  const pool=[...defaults,...data.items.filter(x=>x.kind==="basket"&&!data.disabled.includes(x._id)).map(x=>({...x,id:x._id}))];
  const piles=bins.map(c=>shuffle(pool.filter(x=>x.category===c)));
  const limit=[0,3,5,8][level], deck=[];
  const first=pool.find(x=>x.id===selected);
  if(first){
    deck.push(first);
    const pile=piles[bins.indexOf(first.category)];
    pile.splice(pile.indexOf(first),1);
  }
  while(deck.length<Math.min(config.count||limit,limit)){
    const pile=piles[deck.length%bins.length];
    const x=pile.pop();
    if(x)deck.push(x);
    if(!x)break;
  }
  return {bins,deck:first?deck:shuffle(deck)};
}
