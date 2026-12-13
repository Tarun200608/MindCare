export const rows = text => text.trim().split("\n").map(line=>line.split("|"));
export const categories = rows(`
Personal care|వ్యక్తిగత సంరక్షణ|व्यक्तिगत देखभाल
Kitchen|వంటగది|रसोई
Household|ఇంటి వస్తువులు|घरेलू सामान
Clothing and accessories|దుస్తులు, అలంకరణలు|कपड़े और सामान
Electronics|విద్యుత్ పరికరాలు|इलेक्ट्रॉनिक उपकरण
Food|ఆహారం|भोजन`);
const objects = rows(`
Toothbrush|పళ్ళు తోముకునే బ్రష్|टूथब्रश|Clean our teeth|పళ్ళు తోముకోవడానికి|दाँत साफ़ करने के लिए
Comb|దువ్వెన|कंघी|Comb our hair|జుట్టు దువ్వుకోవడానికి|बाल सँवारने के लिए
Soap|సబ్బు|साबुन|Wash our hands|చేతులు కడుక్కోవడానికి|हाथ धोने के लिए
Towel|తువ్వాలు|तौलिया|Dry our hands|చేతులు తుడుచుకోవడానికి|हाथ सुखाने के लिए
Cup|కప్పు|कप|Drink tea|టీ తాగడానికి|चाय पीने के लिए
Spoon|చెంచా|चम्मच|Stir a drink|పానీయం కలపడానికి|पेय मिलाने के लिए
Plate|పళ్ళెం|थाली|Serve a meal on a flat surface|భోజనం వడ్డించడానికి|खाना परोसने के लिए
Bowl|గిన్నె|कटोरी|Serve dal in a small dish|పప్పు పెట్టుకోవడానికి|दाल परोसने के लिए
Chair|కుర్చీ|कुर्सी|Sit down|కూర్చోవడానికి|बैठने के लिए
Clock|గడియారం|घड़ी|Tell the time on a wall|గోడపై సమయం చూడడానికి|दीवार पर समय देखने के लिए
Keys|తాళంచెవులు|चाबियाँ|Open a lock|తాళం తెరవడానికి|ताला खोलने के लिए
Umbrella|గొడుగు|छाता|Stay dry in the rain|వానలో తడవకుండా ఉండడానికి|बारिश से बचने के लिए
Shirt|చొక్కా|कमीज़|Cover our upper body|శరీరం పైభాగాన్ని కప్పుకోవడానికి|शरीर का ऊपरी हिस्सा ढकने के लिए
Slippers|చెప్పులు|चप्पल|Slip onto our feet at home|ఇంట్లో కాళ్లకు తొడుక్కోవడానికి|घर में पैरों में पहनने के लिए
Spectacles|కళ్ళజోడు|चश्मा|See clearly|స్పష్టంగా చూడడానికి|साफ़ देखने के लिए
Shoes|బూట్లు|जूते|Cover our toes when walking outside|బయట నడిచేటప్పుడు కాలి వేళ్ళను కప్పడానికి|बाहर चलते समय पंजे ढकने के लिए
Mobile phone|మొబైల్ ఫోన్|मोबाइल फ़ोन|Call a friend|స్నేహితులకు ఫోన్ చేయడానికి|दोस्त को फ़ोन करने के लिए
Television|టెలివిజన్|टेलीविज़न|Watch shows on a big screen|పెద్ద తెరపై కార్యక్రమాలు చూడడానికి|बड़े पर्दे पर कार्यक्रम देखने के लिए
Remote control|రిమోట్|रिमोट|Change TV channels|టీవీ ఛానల్ మార్చడానికి|टीवी चैनल बदलने के लिए
Fan|ఫ్యాన్|पंखा|Keep cool with moving air|చల్లటి గాలి కోసం|ठंडी हवा पाने के लिए
Banana|అరటిపండు|केला|Peel and eat a long yellow fruit|పసుపు రంగు పొడవైన పండు ఒలిచి తినడానికి|लंबा पीला फल छीलकर खाने के लिए
Apple|ఆపిల్|सेब|Eat a crunchy red fruit|ఎర్రటి కరకరలాడే పండు తినడానికి|कुरकुरा लाल फल खाने के लिए
Rice|అన్నం|चावल|Eat grains with dal|పప్పుతో కలిపి ధాన్యం తినడానికి|दाल के साथ अनाज खाने के लिए
Milk|పాలు|दूध|Make tea creamy|టీకి పాల రుచి కోసం|चाय को दूधिया बनाने के लिए`).map((r,i)=>({kind:"objects",id:"objects"+i,category:Math.floor(i/4),name:r.slice(0,3),purpose:r.slice(3),picture:"objects:"+i}));

const recipes = `
Lemon Water|నిమ్మరసం|नींबू पानी
An empty glass|ఖాళీ గ్లాసు|खाली गिलास
Pour drinking water|మంచినీళ్లు పోయండి|पीने का पानी डालें
Add lemon juice|నిమ్మరసం కలపండి|नींबू का रस डालें
Add sugar if desired|కావాలంటే చక్కెర వేయండి|चाहें तो चीनी डालें
Stir well|బాగా కలపండి|अच्छी तरह मिलाएँ

Fruit Salad|పండ్ల సలాడ్|फलों की चाट
An empty bowl|ఖాళీ గిన్నె|खाली कटोरा
Add banana slices|అరటి ముక్కలు వేయండి|केले के टुकड़े डालें
Add apple pieces|ఆపిల్ ముక్కలు వేయండి|सेब के टुकड़े डालें
Add grapes|ద్రాక్ష వేయండి|अंगूर डालें
Mix the fruit|పండ్లు కలపండి|फल मिलाएँ

Curd Rice|పెరుగన్నం|दही चावल
Cooked rice in a bowl|గిన్నెలో అన్నం|कटोरे में पके चावल
Mash the rice|అన్నం మెత్తగా చేయండి|चावल मसलें
Add curd|పెరుగు వేయండి|दही डालें
Mix with rice|అన్నంతో కలపండి|चावल के साथ मिलाएँ
Add coriander|కొత్తిమీర వేయండి|धनिया डालें

Buttermilk|మజ్జిగ|छाछ
Curd in a bowl|గిన్నెలో పెరుగు|कटोरे में दही
Whisk the curd|పెరుగు చిలకండి|दही फेंटें
Add water|నీళ్లు పోయండి|पानी डालें
Add cumin powder|జీలకర్ర పొడి వేయండి|जीरा पाउडर डालें
Pour into a glass|గ్లాసులో పోయండి|गिलास में डालें

Sandwich|శాండ్విచ్|सैंडविच
Bread on a plate|పళ్ళెంలో బ్రెడ్|प्लेट में ब्रेड
Spread chutney|చట్నీ పూయండి|चटनी लगाएँ
Add cucumber slices|కీరా ముక్కలు పెట్టండి|खीरे के टुकड़े रखें
Add tomato slices|టమాటా ముక్కలు పెట్టండి|टमाटर के टुकड़े रखें
Cover with bread|పైన బ్రెడ్ పెట్టండి|ऊपर ब्रेड रखें

Tea|టీ|चाय
Water in a pot|గిన్నెలో నీరు|बर्तन में पानी
Tea leaves are added|టీ పొడి వేస్తారు|चायपत्ती डाली जाती है
Milk is added|పాలు పోస్తారు|दूध डाला जाता है
The tea is stirred|టీ కలుపుతారు|चाय मिलाई जाती है
Tea is strained into a cup|కప్పులోకి టీ వడకడతారు|चाय कप में छानी जाती है

Coffee|కాఫీ|कॉफ़ी
An empty mug|ఖాళీ కప్పు|खाली मग
Coffee powder goes in|కాఫీ పొడి వేస్తారు|कॉफ़ी पाउडर डाला जाता है
Milk goes in|పాలు పోస్తారు|दूध डाला जाता है
Sugar is optional|కావాలంటే చక్కెర వేస్తారు|चीनी इच्छानुसार मिलती है
The coffee is stirred|కాఫీ కలుపుతారు|कॉफ़ी मिलाई जाती है

Idli|ఇడ్లీ|इडली
Idli batter|ఇడ్లీ పిండి|इडली का घोल
Oil on the moulds|ఇడ్లీ పాత్రకు నూనె రాస్తారు|साँचों में तेल लगता है
Batter in the moulds|పాత్రలో పిండి పోస్తారు|साँचों में घोल जाता है
Idlis cook in steam|ఆవిరిలో ఇడ్లీలు ఉడుకుతాయి|इडली भाप में पकती है
Idlis are served|ఇడ్లీలు వడ్డిస్తారు|इडली परोसी जाती है`.trim().split("\n\n").map((text,i)=>{
  const [name,...parts]=rows(text);
  return {kind:"kitchen",id:"kitchen"+i,name,picture:"covers:"+i,
    steps:parts.map((name,j)=>({name,picture:(i<4?"cool:":"warm:")+(i%4*5+j)}))};
});
export const catalog=[...recipes,...objects];
export function itemsFor(data,kind,includeDisabled=false){
  return [...catalog,...data.items.map(item=>({...item,id:item._id}))].filter(item=>item.kind===kind && (includeDisabled||!data.disabled.includes(item.id)));
}
function mix(items){
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
export function questions(pool,recipe,level,first){
  const deck=recipe?recipe.steps:mix(pool);
  if(first&&!recipe) deck.unshift(...deck.splice(deck.indexOf(first),1));
  return Array.from({length:level===1?3:5},(_,i)=>{
    const index=i%deck.length;
    const target=deck[index];
    const alternatives=mix(deck.filter(x=>x!==target));
    if(level===3&&!recipe) alternatives.sort((a,b)=>Number(b.category===target.category)-Number(a.category===target.category));
    return {target,previous:recipe&&deck[index-1],purpose:!recipe&&level>1&&i%2===1,options:mix([target,...alternatives.slice(0,level)])};
  });
}
