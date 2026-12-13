import recall from "../recall/words.js";

export const activityExplanations = {
  "familyFamiliarity": [
    "Look at your loved ones, listen to their names and recognize familiar faces.",
    "మీ కుటుంబ సభ్యుల ఫోటోలు చూడండి, వారి పేర్లు వినండి, తెలిసిన ముఖాలను గుర్తించండి.",
    "अपने प्रियजनों की तस्वीरें देखें, उनके नाम सुनें और परिचित चेहरों को पहचानें।"
  ],
  "music": [
    "Listen to your favourite songs and enjoy your musical memories.",
    "మీకు ఇష్టమైన పాటలు వినండి, సంగీత జ్ఞాపకాలను ఆస్వాదించండి.",
    "अपने पसंदीदा गाने सुनें और संगीत से जुड़ी यादों का आनंद लें।"
  ],
  "memoryLane": [
    "Look at your old photographs and remember your happy moments.",
    "మీ పాత ఫోటోలు చూసి ఆనందమైన క్షణాలను గుర్తు చేసుకోండి.",
    "अपनी पुरानी तस्वीरें देखें और खुशी के पलों को याद करें।"
  ],
  "kitchen": [
    "Remember how to prepare familiar recipes through pictures and simple instructions.",
    "చిత్రాలు మరియు సులభమైన సూచనల ద్వారా మీకు తెలిసిన వంటలను ఎలా తయారు చేయాలో గుర్తు చేసుకోండి.",
    "तस्वीरों और आसान निर्देशों की मदद से परिचित व्यंजन बनाने के तरीके याद करें।"
  ],
  "objects": [
    "Look at familiar objects and identify the things you use every day.",
    "మీరు ప్రతిరోజూ ఉపయోగించే వస్తువుల చిత్రాలను చూసి వాటిని గుర్తించండి.",
    "रोज़ इस्तेमाल होने वाली वस्तुओं की तस्वीरें देखें और उन्हें पहचानें।"
  ],
  "basket": [
    "Look at the fruits and vegetables and place them in the correct baskets.",
    "పండ్లు మరియు కూరగాయలను చూసి వాటిని సరైన బుట్టల్లో పెట్టండి.",
    "फलों और सब्ज़ियों को देखकर उन्हें सही टोकरियों में रखें।"
  ]
};

export const dashboardTitles = {
  familyFamiliarity: ["My Loved Ones", "నా ఆత్మీయులు", "मेरे प्रियजन", "family"],
  music: ["Musical Memories", "సంగీత జ్ఞాపకాలు", "संगीत की यादें", "music"],
  memoryLane: ["Memory Lane", "జ్ఞాపకాల బాట", "यादों की राह", "read"],
  kitchen: recall.kitchen, objects: recall.objects, basket: recall.basket,
};

export const openingInstructions = {
  familyFamiliarity: ["See familiar faces and hear their names.", "తెలిసిన ముఖాలను చూసి వారి పేర్లు వినండి.", "परिचित चेहरे देखें और उनके नाम सुनें।"],
  music: ["Listen to favourite songs or sing along.", "ఇష్టమైన పాటలు వినండి లేదా కలిసి పాడండి.", "पसंदीदा गीत सुनें या साथ गाएँ।"],
  memoryLane: ["Look at photographs and listen to your memories.", "ఫొటోలు చూసి మీ జ్ఞాపకాలను వినండి.", "तस्वीरें देखें और अपनी यादें सुनें।"],
};
