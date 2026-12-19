import { insightText } from "./insightText.js";
// Shared, UI-only text. Feature dictionaries can continue to own feature-specific copy.
// `uiText` remains the existing public API; `getUIText` is the normalized API for new code.

const english = {
  needsAttention: "Needs attention",
  back: "Back", next: "Next", previous: "Previous", save: "Save", saveChanges: "Save Changes",
  cancel: "Cancel", close: "Close", edit: "Edit", delete: "Delete", loading: "Loading…",
  error: "Error", success: "Success", retry: "Try again", submit: "Submit", search: "Search",
  patient: "Patient", caregiver: "Caregiver", elder: "Elder", age: "Age", gender: "Gender",
  language: "Language", connected: "Connected", connection: "Connection", messages: "Messages",
  reminder: "Reminder", reminders: "Reminders", active: "Active", inactive: "Inactive",
  yes: "Yes", no: "No", score: "Score", accuracy: "Accuracy", level: "Level",
  complete: "Complete", completed: "Completed", start: "Start", continue: "Continue", replay: "Replay",
  noData: "No data available.", noResults: "No results found.", noReminders: "No reminders yet.",
  noMessages: "No messages yet.", noConnections: "No connections yet.", noActivity: "No activity yet.",
  tryAgain: "Please try again.", confirm: "Confirm", confirmDelete: "Are you sure you want to delete this?",
  confirmRemove: "Are you sure you want to remove this?", somethingWentWrong: "Something went wrong.",
  unableToLoad: "Could not load this information.", unableToSave: "Could not save your changes.",
  savedSuccessfully: "Saved successfully.", updatedSuccessfully: "Updated successfully.",
  deletedSuccessfully: "Deleted successfully.", pleaseWait: "Please wait…", searching: "Searching…",
  notFound: "Not found.", optional: "Optional", today: "Today", date: "Date", time: "Time",
  status: "Status", details: "Details", view: "View", manage: "Manage", home: "Home",
  logout: "Log out", accept: "Accept", reject: "Reject", decline: "Decline", remove: "Remove",
  add: "Add", create: "Create", update: "Update", select: "Select", all: "All", none: "None",
  elderMessages: "Elder Messages", connectedElders: "Connected Elders",
  noElderConnections: "No elder connections yet.", playVoiceMessage: "Play voice message",
  startConversation: "Start a friendly conversation.", writeMessage: "Write a message", send: "Send",
  recordVoiceMessage: "Record voice message", stopAndSendVoiceMessage: "Stop and send voice message",
  sendingVoiceMessage: "Sending voice message…", selectElder: "Select an elder to start messaging.",
  profile: "My Profile", patientAccount: "Patient Account", viewProfile: "View and manage your personal information.",
  editProfile: "Edit Profile", name: "Name", caregiverName: "Caregiver Name", caregiverPhone: "Caregiver Phone",
  notProvided: "Not provided", connectionRequests: "New connection request",
  supportYou: "Someone wants to support you", verifiedCaregiver: "Verified caregiver",
  caregiverRequest: "would like to connect with you as your caregiver.", notNow: "Not now",
  acceptRequest: "Accept request", connectionPrivacy: "You choose who can view your progress. You can manage connections later.",
};

const hindi = {
  needsAttention: "ध्यान देने की ज़रूरत है",
  back: "वापस", next: "आगे", previous: "पिछला", save: "सहेजें", saveChanges: "बदलाव सहेजें", cancel: "रद्द करें", close: "बंद करें", edit: "बदलें", delete: "हटाएँ", loading: "लोड हो रहा है…", error: "त्रुटि", success: "सफल", retry: "फिर कोशिश करें", submit: "जमा करें", search: "खोजें", patient: "रोगी", caregiver: "देखभालकर्ता", elder: "वरिष्ठ", age: "उम्र", gender: "लिंग", language: "भाषा", connected: "जुड़ा हुआ", connection: "संपर्क", messages: "संदेश", reminder: "रिमाइंडर", reminders: "रिमाइंडर", active: "सक्रिय", inactive: "निष्क्रिय", yes: "हाँ", no: "नहीं", score: "स्कोर", accuracy: "सटीकता", level: "स्तर", complete: "पूरा करें", completed: "पूरा हुआ", start: "शुरू करें", continue: "जारी रखें", replay: "फिर चलाएँ", noData: "कोई जानकारी उपलब्ध नहीं है।", noResults: "कोई परिणाम नहीं मिला।", noReminders: "अभी कोई रिमाइंडर नहीं है।", noMessages: "अभी कोई संदेश नहीं है।", noConnections: "अभी कोई संपर्क नहीं है।", noActivity: "अभी कोई गतिविधि नहीं है।", tryAgain: "कृपया फिर कोशिश करें।", confirm: "पुष्टि करें", confirmDelete: "क्या आप इसे हटाना चाहते हैं?", confirmRemove: "क्या आप इसे हटाना चाहते हैं?", somethingWentWrong: "कुछ गलत हो गया।", unableToLoad: "यह जानकारी लोड नहीं हो सकी।", unableToSave: "आपके बदलाव सहेजे नहीं जा सके।", savedSuccessfully: "सफलतापूर्वक सहेजा गया।", updatedSuccessfully: "सफलतापूर्वक बदला गया।", deletedSuccessfully: "सफलतापूर्वक हटाया गया।", pleaseWait: "कृपया प्रतीक्षा करें…", searching: "खोजा जा रहा है…", notFound: "नहीं मिला।", optional: "वैकल्पिक", today: "आज", date: "तारीख", time: "समय", status: "स्थिति", details: "विवरण", view: "देखें", manage: "प्रबंधित करें", home: "होम", logout: "लॉग आउट", accept: "स्वीकार करें", reject: "अस्वीकार करें", decline: "मना करें", remove: "हटाएँ", add: "जोड़ें", create: "बनाएँ", update: "बदलें", select: "चुनें", all: "सभी", none: "कोई नहीं",
  elderMessages: "वरिष्ठों के संदेश", connectedElders: "जुड़े हुए वरिष्ठ", noElderConnections: "अभी कोई वरिष्ठ संपर्क नहीं है।", playVoiceMessage: "आवाज़ वाला संदेश चलाएँ", startConversation: "प्यार से बातचीत शुरू करें।", writeMessage: "संदेश लिखें", send: "भेजें", recordVoiceMessage: "आवाज़ वाला संदेश रिकॉर्ड करें", stopAndSendVoiceMessage: "रोकें और आवाज़ वाला संदेश भेजें", sendingVoiceMessage: "आवाज़ वाला संदेश भेजा जा रहा है…", selectElder: "संदेश शुरू करने के लिए किसी वरिष्ठ को चुनें।", profile: "मेरी प्रोफ़ाइल", patientAccount: "रोगी खाता", viewProfile: "अपनी व्यक्तिगत जानकारी देखें और संभालें।", editProfile: "प्रोफ़ाइल बदलें", name: "नाम", caregiverName: "देखभालकर्ता का नाम", caregiverPhone: "देखभालकर्ता का फ़ोन", notProvided: "उपलब्ध नहीं", connectionRequests: "नया संपर्क अनुरोध", supportYou: "कोई आपकी सहायता करना चाहता है", verifiedCaregiver: "सत्यापित देखभालकर्ता", caregiverRequest: "आपके देखभालकर्ता के रूप में जुड़ना चाहता है।", notNow: "अभी नहीं", acceptRequest: "अनुरोध स्वीकार करें", connectionPrivacy: "आप तय करते हैं कि आपकी प्रगति कौन देख सकता है। आप बाद में संपर्क बदल सकते हैं।",
};

const telugu = {
  needsAttention: "శ్రద్ధ అవసరం",
  back: "వెనుకకు", next: "తదుపరి", previous: "మునుపటి", save: "సేవ్ చేయండి", saveChanges: "మార్పులను సేవ్ చేయండి", cancel: "రద్దు చేయండి", close: "మూసివేయండి", edit: "సవరించండి", delete: "తొలగించండి", loading: "లోడ్ అవుతోంది…", error: "లోపం", success: "విజయవంతం", retry: "మళ్లీ ప్రయత్నించండి", submit: "సమర్పించండి", search: "వెతకండి", patient: "రోగి", caregiver: "సంరక్షకుడు", elder: "పెద్దవారు", age: "వయస్సు", gender: "లింగం", language: "భాష", connected: "కలిసారు", connection: "కనెక్షన్", messages: "సందేశాలు", reminder: "గుర్తుచూపు", reminders: "గుర్తుచూపులు", active: "సక్రియం", inactive: "నిష్క్రియం", yes: "అవును", no: "కాదు", score: "స్కోర్", accuracy: "ఖచ్చితత్వం", level: "స్థాయి", complete: "పూర్తి చేయండి", completed: "పూర్తయింది", start: "ప్రారంభించండి", continue: "కొనసాగించండి", replay: "మళ్లీ వినండి", noData: "సమాచారం అందుబాటులో లేదు.", noResults: "ఫలితాలు లేవు.", noReminders: "ఇంకా గుర్తుచూపులు లేవు.", noMessages: "ఇంకా సందేశాలు లేవు.", noConnections: "ఇంకా కనెక్షన్లు లేవు.", noActivity: "ఇంకా కార్యకలాపాలు లేవు.", tryAgain: "దయచేసి మళ్లీ ప్రయత్నించండి.", confirm: "నిర్ధారించండి", confirmDelete: "దీనిని తొలగించాలా?", confirmRemove: "దీనిని తీసివేయాలా?", somethingWentWrong: "ఏదో లోపం జరిగింది.", unableToLoad: "ఈ సమాచారం లోడ్ కాలేదు.", unableToSave: "మీ మార్పులు సేవ్ కాలేదు.", savedSuccessfully: "విజయవంతంగా సేవ్ అయింది.", updatedSuccessfully: "విజయవంతంగా నవీకరించబడింది.", deletedSuccessfully: "విజయవంతంగా తొలగించబడింది.", pleaseWait: "దయచేసి వేచి ఉండండి…", searching: "వెతుకుతోంది…", notFound: "కనిపించలేదు.", optional: "ఐచ్ఛికం", today: "ఈ రోజు", date: "తేదీ", time: "సమయం", status: "స్థితి", details: "వివరాలు", view: "చూడండి", manage: "నిర్వహించండి", home: "హోమ్", logout: "లాగ్ అవుట్", accept: "అంగీకరించండి", reject: "తిరస్కరించండి", decline: "వద్దు", remove: "తీసివేయండి", add: "జోడించండి", create: "సృష్టించండి", update: "నవీకరించండి", select: "ఎంచుకోండి", all: "అన్నీ", none: "ఏదీ లేదు",
  elderMessages: "పెద్దల సందేశాలు", connectedElders: "కలిసిన పెద్దలు", noElderConnections: "ఇంకా పెద్దల కనెక్షన్లు లేవు.", playVoiceMessage: "వాయిస్ సందేశం వినండి", startConversation: "ఆప్యాయంగా మాట్లాడటం ప్రారంభించండి.", writeMessage: "సందేశం రాయండి", send: "పంపండి", recordVoiceMessage: "వాయిస్ సందేశం రికార్డ్ చేయండి", stopAndSendVoiceMessage: "ఆపి వాయిస్ సందేశం పంపండి", sendingVoiceMessage: "వాయిస్ సందేశం పంపుతోంది…", selectElder: "సందేశం ప్రారంభించడానికి ఒక పెద్దవారిని ఎంచుకోండి.", profile: "నా ప్రొఫైల్", patientAccount: "రోగి ఖాతా", viewProfile: "మీ వ్యక్తిగత సమాచారాన్ని చూడండి, నిర్వహించండి.", editProfile: "ప్రొఫైల్ సవరించండి", name: "పేరు", caregiverName: "సంరక్షకుని పేరు", caregiverPhone: "సంరక్షకుని ఫోన్", notProvided: "అందించలేదు", connectionRequests: "కొత్త కనెక్షన్ అభ్యర్థన", supportYou: "ఎవరో మీకు సహాయం చేయాలనుకుంటున్నారు", verifiedCaregiver: "ధృవీకరించిన సంరక్షకుడు", caregiverRequest: "మీ సంరక్షకునిగా కనెక్ట్ కావాలనుకుంటున్నారు.", notNow: "ఇప్పుడు కాదు", acceptRequest: "అభ్యర్థన అంగీకరించండి", connectionPrivacy: "మీ పురోగతిని ఎవరు చూడాలో మీరు నిర్ణయిస్తారు. కనెక్షన్లను తర్వాత నిర్వహించవచ్చు.",
};

const patientProfileEnglish = {
  loadingProfile: "Loading profile…", failedToLoadProfile: "Failed to load patient profile",
  patientAccountInformationMissing: "Patient account information is missing.", patientProfileNotFound: "Patient profile not found.",
  failedToUpdateProfile: "Failed to update profile", profileUpdatedSuccessfully: "Profile updated successfully.",
  years: "years", yearsOld: "years old", cognitiveLevel: "Cognitive Level", caregiverInformation: "Caregiver Information",
  phoneNumberNotProvided: "Phone number not provided", accountStatus: "Account Status",
  updatePatientInformation: "Update Patient Information", female: "Female", male: "Male", other: "Other",
};
const patientProfileHindi = {
  loadingProfile: "प्रोफ़ाइल लोड हो रही है…", failedToLoadProfile: "रोगी प्रोफ़ाइल लोड नहीं हो सकी",
  patientAccountInformationMissing: "रोगी खाते की जानकारी उपलब्ध नहीं है।", patientProfileNotFound: "रोगी प्रोफ़ाइल नहीं मिली।",
  failedToUpdateProfile: "प्रोफ़ाइल बदली नहीं जा सकी", profileUpdatedSuccessfully: "प्रोफ़ाइल सफलतापूर्वक बदल दी गई।",
  years: "वर्ष", yearsOld: "वर्ष के", cognitiveLevel: "संज्ञानात्मक स्तर", caregiverInformation: "देखभालकर्ता की जानकारी",
  phoneNumberNotProvided: "फ़ोन नंबर उपलब्ध नहीं है", accountStatus: "खाते की स्थिति",
  updatePatientInformation: "रोगी की जानकारी बदलें", female: "महिला", male: "पुरुष", other: "अन्य",
};
const patientProfileTelugu = {
  loadingProfile: "ప్రొఫైల్ లోడ్ అవుతోంది…", failedToLoadProfile: "రోగి ప్రొఫైల్ లోడ్ కాలేదు",
  patientAccountInformationMissing: "రోగి ఖాతా సమాచారం అందుబాటులో లేదు.", patientProfileNotFound: "రోగి ప్రొఫైల్ కనిపించలేదు.",
  failedToUpdateProfile: "ప్రొఫైల్ నవీకరించబడలేదు", profileUpdatedSuccessfully: "ప్రొఫైల్ విజయవంతంగా నవీకరించబడింది.",
  years: "సంవత్సరాలు", yearsOld: "సంవత్సరాల వయస్సు", cognitiveLevel: "జ్ఞాన స్థాయి", caregiverInformation: "సంరక్షకుని సమాచారం",
  phoneNumberNotProvided: "ఫోన్ నంబర్ అందించలేదు", accountStatus: "ఖాతా స్థితి",
  updatePatientInformation: "రోగి సమాచారాన్ని నవీకరించండి", female: "స్త్రీ", male: "పురుషుడు", other: "ఇతర",
};
const patientReminderListEnglish = {
  patientReminders: "Patient Reminders", myReminders: "My Reminders",
  reminderPageDescription: "View your scheduled medicines, activities, hydration, and appointments.",
  todaysRoutine: "Today's routine", activeReminder: "active reminder", activeReminders: "active reminders",
  caregiverHasNotAddedReminders: "Your caregiver has not added any reminders yet.",
  medicine: "Medicine", hydration: "Hydration", dailyActivity: "Daily Activity", appointment: "Appointment",
  everyDay: "Every day", everyWeek: "Every week", once: "Once",
  loadingReminders: "Loading reminders…", failedToLoadReminders: "Failed to load reminders",
  unableToLoadReminders: "Unable to load reminders.",
};
const patientReminderListHindi = {
  patientReminders: "रोगी रिमाइंडर", myReminders: "मेरे रिमाइंडर",
  reminderPageDescription: "अपनी तय दवाइयाँ, गतिविधियाँ, पानी पीने के रिमाइंडर और अपॉइंटमेंट देखें।",
  todaysRoutine: "आज की दिनचर्या", activeReminder: "सक्रिय रिमाइंडर", activeReminders: "सक्रिय रिमाइंडर",
  caregiverHasNotAddedReminders: "आपके देखभालकर्ता ने अभी कोई रिमाइंडर नहीं जोड़ा है।",
  medicine: "दवा", hydration: "पानी पीना", dailyActivity: "दैनिक गतिविधि", appointment: "अपॉइंटमेंट",
  everyDay: "हर दिन", everyWeek: "हर सप्ताह", once: "एक बार",
  loadingReminders: "रिमाइंडर लोड हो रहे हैं…", failedToLoadReminders: "रिमाइंडर लोड नहीं हो सके",
  unableToLoadReminders: "रिमाइंडर लोड नहीं हो सके।",
};
const patientReminderListTelugu = {
  patientReminders: "రోగి గుర్తుచూపులు", myReminders: "నా గుర్తుచూపులు",
  reminderPageDescription: "మీ నిర్ణయించిన మందులు, కార్యకలాపాలు, నీరు తాగే గుర్తుచూపులు మరియు అపాయింట్‌మెంట్‌లను చూడండి.",
  todaysRoutine: "ఈ రోజు దినచర్య", activeReminder: "సక్రియ గుర్తుచూపు", activeReminders: "సక్రియ గుర్తుచూపులు",
  caregiverHasNotAddedReminders: "మీ సంరక్షకుడు ఇంకా గుర్తుచూపులను జోడించలేదు.",
  medicine: "మందు", hydration: "నీరు తాగడం", dailyActivity: "రోజువారీ కార్యకలాపం", appointment: "అపాయింట్‌మెంట్",
  everyDay: "ప్రతి రోజు", everyWeek: "ప్రతి వారం", once: "ఒకసారి",
  loadingReminders: "గుర్తుచూపులు లోడ్ అవుతున్నాయి…", failedToLoadReminders: "గుర్తుచూపులు లోడ్ కాలేదు",
  unableToLoadReminders: "గుర్తుచూపులు లోడ్ కాలేదు.",
};
const patientReminderOverlayEnglish = { gotIt: "Got It" };
const patientReminderOverlayHindi = { gotIt: "समझ गया" };
const patientReminderOverlayTelugu = { gotIt: "అర్థమైంది" };
const reminderManagerEnglish = {
  authenticationRequired: "Authentication required.", failedToLoadConnectedPatients: "Failed to load connected patients",
  noAcceptedPatientsConnected: "No accepted patients are connected to this caregiver.", titleAndCompleteTimeRequired: "Title and a complete time are required.",
  failedToCreateReminder: "Failed to create reminder", failedToUpdateReminder: "Failed to update reminder",
  reminderCreatedSuccessfully: "Reminder created successfully.", reminderUpdatedSuccessfully: "Reminder updated successfully.",
  failedToDeleteReminder: "Failed to delete reminder", reminderDeletedSuccessfully: "Reminder deleted successfully.",
  backToDashboard: "Back to dashboard", caregiverTools: "Caregiver Tools",
  reminderManagerDescription: "Plan gentle prompts for medicines, hydration, activities and appointments.",
  reminderOverview: "Reminder overview", editReminder: "Edit Reminder", createReminder: "Create Reminder",
  updateReminderDetails: "Update the details", setNewReminder: "Set a New Reminder", reminderType: "Reminder type",
  title: "Title", description: "Description", exampleMorningMedicine: "Example: Morning medicine",
  addSimpleInstructions: "Add simple instructions", hour: "Hour", minute: "Minute", hourPlaceholder: "HH", minutePlaceholder: "MM", repeat: "Repeat",
  cancelEditing: "Cancel editing", activeRemindersHeading: "Active Reminders", yourCareSchedule: "Your Care Schedule",
  createFirstReminder: "Create the first reminder to help your patient stay on track.",
};
const reminderManagerHindi = {
  authenticationRequired: "पहचान की पुष्टि आवश्यक है।", failedToLoadConnectedPatients: "जुड़े हुए रोगियों को लोड नहीं किया जा सका",
  noAcceptedPatientsConnected: "इस देखभालकर्ता से कोई स्वीकृत रोगी नहीं जुड़ा है।", titleAndCompleteTimeRequired: "शीर्षक और पूरा समय देना आवश्यक है।",
  failedToCreateReminder: "रिमाइंडर बनाया नहीं जा सका", failedToUpdateReminder: "रिमाइंडर बदला नहीं जा सका",
  reminderCreatedSuccessfully: "रिमाइंडर सफलतापूर्वक बना दिया गया।", reminderUpdatedSuccessfully: "रिमाइंडर सफलतापूर्वक बदल दिया गया।",
  failedToDeleteReminder: "रिमाइंडर हटाया नहीं जा सका", reminderDeletedSuccessfully: "रिमाइंडर सफलतापूर्वक हटा दिया गया।",
  backToDashboard: "डैशबोर्ड पर वापस जाएँ", caregiverTools: "देखभालकर्ता के साधन",
  reminderManagerDescription: "दवाइयों, पानी पीने, गतिविधियों और अपॉइंटमेंट के लिए सरल याद दिलाने की सूचना बनाएँ।",
  reminderOverview: "रिमाइंडर का सार", editReminder: "रिमाइंडर बदलें", createReminder: "रिमाइंडर बनाएँ",
  updateReminderDetails: "जानकारी बदलें", setNewReminder: "नया रिमाइंडर बनाएँ", reminderType: "रिमाइंडर का प्रकार",
  title: "शीर्षक", description: "विवरण", exampleMorningMedicine: "उदाहरण: सुबह की दवा",
  addSimpleInstructions: "सरल निर्देश जोड़ें", hour: "घंटा", minute: "मिनट", hourPlaceholder: "HH", minutePlaceholder: "MM", repeat: "दोहराएँ",
  cancelEditing: "बदलाव रद्द करें", activeRemindersHeading: "सक्रिय रिमाइंडर", yourCareSchedule: "आपकी देखभाल की समय-सारिणी",
  createFirstReminder: "अपने रोगी को समय पर रखने में मदद के लिए पहला रिमाइंडर बनाएँ।",
};
const reminderManagerTelugu = {
  authenticationRequired: "గుర్తింపు నిర్ధారణ అవసరం.", failedToLoadConnectedPatients: "కనెక్ట్ అయిన రోగులను లోడ్ చేయలేకపోయాము",
  noAcceptedPatientsConnected: "ఈ సంరక్షకుడికి అంగీకరించిన రోగులు ఎవరూ కనెక్ట్ కాలేదు.", titleAndCompleteTimeRequired: "శీర్షిక మరియు పూర్తి సమయం అవసరం.",
  failedToCreateReminder: "గుర్తుచూపు సృష్టించబడలేదు", failedToUpdateReminder: "గుర్తుచూపు నవీకరించబడలేదు",
  reminderCreatedSuccessfully: "గుర్తుచూపు విజయవంతంగా సృష్టించబడింది.", reminderUpdatedSuccessfully: "గుర్తుచూపు విజయవంతంగా నవీకరించబడింది.",
  failedToDeleteReminder: "గుర్తుచూపు తొలగించబడలేదు", reminderDeletedSuccessfully: "గుర్తుచూపు విజయవంతంగా తొలగించబడింది.",
  backToDashboard: "డ్యాష్‌బోర్డ్‌కు తిరిగి వెళ్లండి", caregiverTools: "సంరక్షకుని సాధనాలు",
  reminderManagerDescription: "మందులు, నీరు తాగడం, కార్యకలాపాలు మరియు అపాయింట్‌మెంట్‌ల కోసం మృదువైన గుర్తుచూపులను ప్లాన్ చేయండి.",
  reminderOverview: "గుర్తుచూపు సారాంశం", editReminder: "గుర్తుచూపును సవరించండి", createReminder: "గుర్తుచూపును సృష్టించండి",
  updateReminderDetails: "వివరాలను నవీకరించండి", setNewReminder: "కొత్త గుర్తుచూపును సెట్ చేయండి", reminderType: "గుర్తుచూపు రకం",
  title: "శీర్షిక", description: "వివరణ", exampleMorningMedicine: "ఉదాహరణ: ఉదయం మందు",
  addSimpleInstructions: "సులభమైన సూచనలు జోడించండి", hour: "గంట", minute: "నిమిషం", hourPlaceholder: "HH", minutePlaceholder: "MM", repeat: "పునరావృతం",
  cancelEditing: "సవరణను రద్దు చేయండి", activeRemindersHeading: "సక్రియ గుర్తుచూపులు", yourCareSchedule: "మీ సంరక్షణ సమయపట్టిక",
  createFirstReminder: "మీ రోగి క్రమంలో ఉండేందుకు సహాయంగా మొదటి గుర్తుచూపును సృష్టించండి.",
};
const caregiverDashboardEnglish = {
  caregiverDashboard: "Caregiver Dashboard", patientOverview: "Patient Overview", carePlan: "Care Plan", dailyCarePlan: "Today's Care Plan", pendingActions: "Pending Actions", actionHistory: "Action History", currentStatus: "Current status", markCompleted: "Mark Completed", dismiss: "Dismiss", overallProgress: "Overall Progress", recentSessions: "Recent Sessions", cognitiveHealthTrend: "Cognitive Health Trend", smartAlerts: "Smart Alerts", dailyCareRoutine: "Daily Care Routine", latestMood: "Latest Mood", reason: "Reason", loadingPatientProgress: "Loading patient progress…", overviewIntro: "Monitor cognitive health and daily progress at a glance.", progressRange: "Progress range", recentActivity: "Recent activity", patientCode: "Patient Code", overallStatus: "Overall status", predictiveCognitiveAnalytics: "Predictive Cognitive Analytics", analyticsNote: "Performance trend from activity history. It is not a medical diagnosis.", insufficientData: "Insufficient data", overallTrend: "Overall trend", riskLevel: "Risk level", confidence: "Confidence", dataAvailable: "Data available", gamesCompleted: "Games Completed", totalSessions: "Total sessions", adherence: "Adherence", reminderCompletion: "Reminder completion", cognitivePerformance: "Cognitive Performance", performanceOverview: "Performance Overview", currentPerformance: "Current performance across cognitive activities.", cognitiveTrend: "Cognitive Trend", recentAccuracy: "Recent accuracy across completed activities.", aiRecommendation: "AI Recommendation", try: "Try", recommendedLevel: "Recommended Level", noMoodCheckIn: "No mood check-in recorded yet.", caregiverInsights: "Caregiver Insights", alertsHelp: "Only items that may require your attention.", reminderAdherence: "Reminder Adherence", routineHelp: "How consistently the patient completes scheduled reminders.", missed: "Missed", reminderHistory: "Reminder History", recentReminders: "Recent Reminders", activityHelp: "Latest completed cognitive activities.", noProgress: "No progress data available yet.", noHistory: "No activity history available yet.", viewAllSessions: "View All Sessions", priority: "Priority", acrossActivities: "Across activities", attention: "Attention", dashboard: "Dashboard", family: "Family", history: "History", insights: "Insights", memory: "Memory", mood: "Mood", noMood: "No mood check recorded", noReminderHistory: "No reminder history available yet.", objectRecognition: "Object Recognition", objects: "Objects", overview: "Overview", pattern: "Pattern", patternRecognition: "Pattern Recognition", pending: "Pending", predictive: "Predictive", progress: "Progress", recommendation: "Recommendation", reminderListHelp: "A short list of recent reminder activity.", routine: "Routine", routineRecall: "Daily Routine Recall", showAll: "Show All", showLess: "Show Less", total: "Total",
};
const caregiverDashboardHindi = {
  caregiverDashboard: "देखभालकर्ता डैशबोर्ड", patientOverview: "रोगी का सारांश", carePlan: "देखभाल योजना", dailyCarePlan: "आज की देखभाल योजना", pendingActions: "लंबित कार्य", actionHistory: "कार्य इतिहास", currentStatus: "वर्तमान स्थिति", markCompleted: "पूरा करें", dismiss: "हटाएँ", overallProgress: "कुल प्रगति", recentSessions: "हाल के सत्र", cognitiveHealthTrend: "संज्ञानात्मक स्वास्थ्य रुझान", smartAlerts: "स्मार्ट चेतावनियाँ", dailyCareRoutine: "दैनिक देखभाल दिनचर्या", latestMood: "नवीनतम मनोदशा", reason: "कारण", loadingPatientProgress: "रोगी की प्रगति लोड हो रही है…", overviewIntro: "संज्ञानात्मक स्वास्थ्य और दैनिक प्रगति एक नज़र में देखें।", progressRange: "प्रगति सीमा", recentActivity: "हाल की गतिविधि", patientCode: "रोगी कोड", overallStatus: "कुल स्थिति", predictiveCognitiveAnalytics: "पूर्वानुमानित संज्ञानात्मक विश्लेषण", analyticsNote: "गतिविधि इतिहास से प्रदर्शन रुझान। यह चिकित्सकीय निदान नहीं है।", insufficientData: "पर्याप्त जानकारी नहीं", overallTrend: "कुल रुझान", riskLevel: "जोखिम स्तर", confidence: "विश्वास", dataAvailable: "उपलब्ध जानकारी", gamesCompleted: "पूरे खेल", totalSessions: "कुल सत्र", adherence: "पालन", reminderCompletion: "रिमाइंडर पूरा करना", cognitivePerformance: "संज्ञानात्मक प्रदर्शन", performanceOverview: "प्रदर्शन सारांश", currentPerformance: "संज्ञानात्मक गतिविधियों में वर्तमान प्रदर्शन।", cognitiveTrend: "संज्ञानात्मक रुझान", recentAccuracy: "पूरी की गई गतिविधियों में हाल की सटीकता।", aiRecommendation: "AI सुझाव", try: "करें", recommendedLevel: "सुझाया गया स्तर", noMoodCheckIn: "अभी कोई मनोदशा जाँच दर्ज नहीं है।", caregiverInsights: "देखभालकर्ता जानकारी", alertsHelp: "केवल वे बातें जिन्हें आपके ध्यान की आवश्यकता हो सकती है।", reminderAdherence: "रिमाइंडर पालन", routineHelp: "रोगी तय रिमाइंडर कितनी नियमितता से पूरा करता है।", missed: "छूटा", reminderHistory: "रिमाइंडर इतिहास", recentReminders: "हाल के रिमाइंडर", activityHelp: "हाल की पूरी की गई संज्ञानात्मक गतिविधियाँ।", noProgress: "अभी प्रगति की जानकारी उपलब्ध नहीं है।", noHistory: "अभी गतिविधि इतिहास उपलब्ध नहीं है।", viewAllSessions: "सभी सत्र देखें", priority: "प्राथमिकता", acrossActivities: "सभी गतिविधियों में", attention: "ध्यान", dashboard: "डैशबोर्ड", family: "परिवार", history: "इतिहास", insights: "जानकारी", memory: "स्मृति", mood: "मनोदशा", noMood: "कोई मनोदशा जाँच दर्ज नहीं है", noReminderHistory: "अभी रिमाइंडर इतिहास उपलब्ध नहीं है।", objectRecognition: "वस्तु पहचान", objects: "वस्तुएँ", overview: "सारांश", pattern: "पैटर्न", patternRecognition: "पैटर्न पहचान", pending: "लंबित", predictive: "पूर्वानुमान", progress: "प्रगति", recommendation: "सुझाव", reminderListHelp: "हाल की रिमाइंडर गतिविधि की छोटी सूची।", routine: "दिनचर्या", routineRecall: "दैनिक दिनचर्या स्मरण", showAll: "सभी दिखाएँ", showLess: "कम दिखाएँ", total: "कुल",
};
const caregiverDashboardTelugu = {
  caregiverDashboard: "సంరక్షకుల డ్యాష్‌బోర్డ్", patientOverview: "రోగి సమీక్ష", carePlan: "సంరక్షణ ప్రణాళిక", dailyCarePlan: "నేటి సంరక్షణ ప్రణాళిక", pendingActions: "పెండింగ్ చర్యలు", actionHistory: "చర్యల చరిత్ర", currentStatus: "ప్రస్తుత స్థితి", markCompleted: "పూర్తయినట్లు గుర్తించండి", dismiss: "తొలగించండి", overallProgress: "మొత్తం పురోగతి", recentSessions: "ఇటీవలి సెషన్‌లు", cognitiveHealthTrend: "జ్ఞాన ఆరోగ్య ధోరణి", smartAlerts: "స్మార్ట్ హెచ్చరికలు", dailyCareRoutine: "రోజువారీ సంరక్షణ దినచర్య", latestMood: "తాజా మానసిక స్థితి", reason: "కారణం", loadingPatientProgress: "రోగి పురోగతిని లోడ్ చేస్తోంది…", overviewIntro: "జ్ఞాన ఆరోగ్యాన్ని మరియు రోజువారీ పురోగతిని ఒక చూపులో చూడండి.", progressRange: "పురోగతి పరిధి", recentActivity: "ఇటీవలి కార్యకలాపం", patientCode: "రోగి కోడ్", overallStatus: "మొత్తం స్థితి", predictiveCognitiveAnalytics: "అంచనా జ్ఞాన విశ్లేషణ", analyticsNote: "కార్యకలాపాల చరిత్రలోని పనితీరు ధోరణి. ఇది వైద్య నిర్ధారణ కాదు.", insufficientData: "తగిన సమాచారం లేదు", overallTrend: "మొత్తం ధోరణి", riskLevel: "ప్రమాద స్థాయి", confidence: "విశ్వసనీయత", dataAvailable: "అందుబాటులో ఉన్న సమాచారం", gamesCompleted: "పూర్తయిన ఆటలు", totalSessions: "మొత్తం సెషన్‌లు", adherence: "పాటింపు", reminderCompletion: "గుర్తుచూపు పూర్తి చేయడం", cognitivePerformance: "జ్ఞాన పనితీరు", performanceOverview: "పనితీరు సమీక్ష", currentPerformance: "జ్ఞాన కార్యకలాపాల్లో ప్రస్తుత పనితీరు.", cognitiveTrend: "జ్ఞాన ధోరణి", recentAccuracy: "పూర్తయిన కార్యకలాపాల్లో ఇటీవలి ఖచ్చితత్వం.", aiRecommendation: "AI సూచన", try: "ప్రయత్నించండి", recommendedLevel: "సూచించిన స్థాయి", noMoodCheckIn: "ఇంకా మానసిక స్థితి నమోదు లేదు.", caregiverInsights: "సంరక్షకుల అవగాహనలు", alertsHelp: "మీ దృష్టి అవసరమైన అంశాలనే చూపిస్తుంది.", reminderAdherence: "గుర్తుచూపు పాటింపు", routineHelp: "రోగి నిర్ణయించిన గుర్తుచూపులను ఎంత క్రమంగా పూర్తి చేస్తున్నారో చూపిస్తుంది.", missed: "మిస్ అయినవి", reminderHistory: "గుర్తుచూపు చరిత్ర", recentReminders: "ఇటీవలి గుర్తుచూపులు", activityHelp: "ఇటీవల పూర్తి చేసిన జ్ఞాన కార్యకలాపాలు.", noProgress: "ఇంకా పురోగతి సమాచారం అందుబాటులో లేదు.", noHistory: "ఇంకా కార్యకలాపాల చరిత్ర అందుబాటులో లేదు.", viewAllSessions: "అన్ని సెషన్‌లను చూడండి", priority: "ప్రాధాన్యత", acrossActivities: "అన్ని కార్యకలాపాల్లో",
};
const caregiverDashboardAdditionalTelugu = {
  attention: "శ్రద్ధ", dashboard: "డ్యాష్‌బోర్డ్", family: "కుటుంబం", history: "చరిత్ర", insights: "అవగాహనలు", memory: "జ్ఞాపకశక్తి", mood: "మానసిక స్థితి", noMood: "మానసిక స్థితి తనిఖీ నమోదు కాలేదు", noReminderHistory: "ఇంకా గుర్తుచూపు చరిత్ర అందుబాటులో లేదు.", objectRecognition: "వస్తు గుర్తింపు", objects: "వస్తువులు", overview: "సమీక్ష", pattern: "నమూనా", patternRecognition: "నమూనా గుర్తింపు", pending: "పెండింగ్", predictive: "అంచనా", progress: "పురోగతి", recommendation: "సూచన", reminderListHelp: "ఇటీవలి గుర్తుచూపు కార్యకలాపాల చిన్న జాబితా.", routine: "దినచర్య", routineRecall: "రోజువారీ దినచర్య గుర్తింపు", showAll: "అన్నీ చూపండి", showLess: "తక్కువ చూపండి", total: "మొత్తం",
};
const caregiverDashboardTemplatesEnglish = {
  insightNotEnoughData: "Not enough data to determine cognitive performance yet.", insightNoCompletedActivities: "Not enough completed activities to determine cognitive performance yet.", strongPerformance: "Strong Performance", needsSupport: "Needs Support", needsFocus: "Needs Focus", insightStrongMessage: "Performance is strong across the completed cognitive activities. Continue regular practice to maintain progress.", insightNeedsSupportMessage: "{activity} performance is currently {score}%. Additional practice and caregiver support may be helpful.", insightNeedsFocusMessage: "{activity} is currently the main area needing additional practice, while other completed activities are performing well.", insightNeedsAttentionMessage: "Some cognitive activities are below the expected range. {activity} is currently the lowest-performing area and should receive additional practice.", activityPerformanceNeedsAttention: "{activity} performance needs attention.", remindersMissed: "{count} reminder(s) missed.", overallStableMessage: "Recent cognitive performance and daily routine adherence are stable.", overallStableAction: "Continue regular cognitive activities and daily routines.", overallNeedsAttentionMessage: "Recent activity or routine adherence shows areas that need caregiver attention.", overallNeedsAttentionAction: "Review lower-performing activities and encourage the recommended cognitive activity.", overallMonitorMessage: "Some recent areas show room for improvement and should be monitored.", overallMonitorAction: "Encourage regular cognitive activities and follow up on missed reminders.", trendContinueMessage: "Continue activities to establish a clearer trend.", trendImprovingMessage: "Recent accuracy is improving compared with earlier sessions.", trendDecliningMessage: "Recent accuracy has declined compared with earlier sessions.", trendStableMessage: "Recent accuracy is relatively stable.", trendNotEnoughData: "Not enough recent data to determine a trend.", needsMonitoring: "Needs Monitoring", generallyImproving: "Generally Improving", generallyStable: "Generally Stable", trendMultipleDecline: "Multiple cognitive activities show a recent decline and should be monitored closely.", trendDecliningActivity: "{activity} shows a recent decline and should be monitored.", trendImprovingMultiple: "Recent cognitive performance is improving across multiple activities.", trendImprovingSome: "Recent performance is improving in some cognitive activities while other areas remain stable.", trendStableAvailable: "Recent cognitive performance is generally stable across the available activities.", performanceAlertTitle: "{activity} Performance Alert", monitoringAlertTitle: "{activity} Needs Monitoring", performanceSupportMessage: "{activity} performance is currently {score}%. Additional support may be needed.", performanceCurrentMessage: "{activity} performance is currently {score}%.", encourageRoutineRecall: "Encourage regular routine recall practice.", encouragePatternRecognition: "Encourage additional pattern recognition practice.", encourageObjectRecognition: "Encourage additional object recognition practice.", lowReminderAdherence: "Low Reminder Adherence", lowReminderMessage: "The patient has missed {count} reminder(s).", checkDailyRoutineAction: "Check whether the patient needs help following the daily routine.", droppingReminderAdherence: "Reminder Adherence Dropping", reminderAdherenceCurrent: "Reminder adherence is currently {rate}%.", followUpMissedReminders: "Follow up with the patient about missed reminders.", memoryAlert: "Memory Alert", attentionAlert: "Attention Alert", reviewMemoryAction: "Review recent memory activity and encourage regular practice.", reviewAttentionAction: "Review recent attention activity and encourage regular practice.", authenticationRequired: "Authentication required.", failedToLoadConnectedPatients: "Failed to load connected patients", noAcceptedConnectedPatients: "No accepted patients are connected to this caregiver.", failedToLoadDashboardAnalytics: "Failed to load dashboard analytics", unableToLoadPatientInformation: "Unable to load patient information.", unableToUpdateAction: "Unable to update action.", actionNotSaved: "The action was not saved with the requested status.", allRecommendedActionsHandled: "All recommended actions have been handled. Continue regular monitoring.", progressChartRange: "Progress chart range", sessionNumber: "Session {number}",
};
const caregiverDashboardTemplatesHindi = {
  allRecommendedActionsHandled: "सभी सुझाए गए कार्य पूरे कर लिए गए हैं। नियमित निगरानी जारी रखें।",
  insightNotEnoughData: "संज्ञानात्मक प्रदर्शन जानने के लिए अभी पर्याप्त जानकारी नहीं है।", insightNoCompletedActivities: "संज्ञानात्मक प्रदर्शन जानने के लिए अभी पर्याप्त पूर्ण गतिविधियाँ नहीं हैं।", strongPerformance: "मजबूत प्रदर्शन", needsSupport: "सहायता की आवश्यकता", needsFocus: "ध्यान की आवश्यकता", insightStrongMessage: "पूर्ण की गई संज्ञानात्मक गतिविधियों में प्रदर्शन अच्छा है। प्रगति बनाए रखने के लिए नियमित अभ्यास जारी रखें।", insightNeedsSupportMessage: "{activity} में प्रदर्शन अभी {score}% है। अतिरिक्त अभ्यास और देखभालकर्ता की सहायता उपयोगी हो सकती है।", insightNeedsFocusMessage: "{activity} को अभी अतिरिक्त अभ्यास की सबसे अधिक आवश्यकता है, जबकि अन्य पूर्ण गतिविधियों में प्रदर्शन अच्छा है।", insightNeedsAttentionMessage: "कुछ संज्ञानात्मक गतिविधियाँ अपेक्षित स्तर से नीचे हैं। {activity} में प्रदर्शन सबसे कम है और अतिरिक्त अभ्यास की आवश्यकता है।", activityPerformanceNeedsAttention: "{activity} के प्रदर्शन पर ध्यान देने की आवश्यकता है।", remindersMissed: "{count} रिमाइंडर छूटे हैं।", overallStableMessage: "हाल का संज्ञानात्मक प्रदर्शन और दैनिक दिनचर्या का पालन स्थिर है।", overallStableAction: "नियमित संज्ञानात्मक गतिविधियाँ और दैनिक दिनचर्या जारी रखें।", overallNeedsAttentionMessage: "हाल की गतिविधि या दिनचर्या के पालन में ऐसे क्षेत्र हैं जिन पर देखभालकर्ता का ध्यान चाहिए।", overallNeedsAttentionAction: "कम प्रदर्शन वाली गतिविधियों की समीक्षा करें और सुझाई गई संज्ञानात्मक गतिविधि के लिए प्रोत्साहित करें।", overallMonitorMessage: "हाल के कुछ क्षेत्रों में सुधार की गुंजाइश है और निगरानी की जानी चाहिए।", overallMonitorAction: "नियमित संज्ञानात्मक गतिविधियों के लिए प्रोत्साहित करें और छूटे रिमाइंडर पर बात करें।", trendContinueMessage: "स्पष्ट रुझान बनाने के लिए गतिविधियाँ जारी रखें।", trendImprovingMessage: "पहले के सत्रों की तुलना में हाल की सटीकता बेहतर हो रही है।", trendDecliningMessage: "पहले के सत्रों की तुलना में हाल की सटीकता कम हुई है।", trendStableMessage: "हाल की सटीकता अपेक्षाकृत स्थिर है।", trendNotEnoughData: "रुझान जानने के लिए हाल का पर्याप्त डेटा नहीं है।", needsMonitoring: "निगरानी आवश्यक", generallyImproving: "सामान्य रूप से सुधार", generallyStable: "सामान्य रूप से स्थिर", trendMultipleDecline: "कई संज्ञानात्मक गतिविधियों में हाल में गिरावट दिख रही है और उन पर नज़दीकी निगरानी चाहिए।", trendDecliningActivity: "{activity} में हाल में गिरावट दिखी है और निगरानी की जानी चाहिए।", trendImprovingMultiple: "कई गतिविधियों में हाल का संज्ञानात्मक प्रदर्शन बेहतर हो रहा है।", trendImprovingSome: "कुछ संज्ञानात्मक गतिविधियों में हाल का प्रदर्शन बेहतर हो रहा है, जबकि अन्य क्षेत्र स्थिर हैं।", trendStableAvailable: "उपलब्ध गतिविधियों में हाल का संज्ञानात्मक प्रदर्शन सामान्य रूप से स्थिर है।", performanceAlertTitle: "{activity} प्रदर्शन चेतावनी", monitoringAlertTitle: "{activity} को निगरानी की आवश्यकता", performanceSupportMessage: "{activity} में प्रदर्शन अभी {score}% है। अतिरिक्त सहायता की आवश्यकता हो सकती है।", performanceCurrentMessage: "{activity} में प्रदर्शन अभी {score}% है।", encourageRoutineRecall: "नियमित दिनचर्या-स्मरण अभ्यास के लिए प्रोत्साहित करें।", encouragePatternRecognition: "अतिरिक्त पैटर्न-पहचान अभ्यास के लिए प्रोत्साहित करें।", encourageObjectRecognition: "अतिरिक्त वस्तु-पहचान अभ्यास के लिए प्रोत्साहित करें।", lowReminderAdherence: "रिमाइंडर पालन कम है", lowReminderMessage: "रोगी के {count} रिमाइंडर छूटे हैं।", checkDailyRoutineAction: "जाँचें कि रोगी को दैनिक दिनचर्या का पालन करने में सहायता चाहिए या नहीं।", droppingReminderAdherence: "रिमाइंडर पालन घट रहा है", reminderAdherenceCurrent: "रिमाइंडर पालन अभी {rate}% है।", followUpMissedReminders: "छूटे रिमाइंडर के बारे में रोगी से बात करें।", memoryAlert: "स्मृति चेतावनी", attentionAlert: "ध्यान चेतावनी", reviewMemoryAction: "हाल की स्मृति गतिविधि की समीक्षा करें और नियमित अभ्यास के लिए प्रोत्साहित करें।", reviewAttentionAction: "हाल की ध्यान गतिविधि की समीक्षा करें और नियमित अभ्यास के लिए प्रोत्साहित करें।", authenticationRequired: "पहचान सत्यापन आवश्यक है।", failedToLoadConnectedPatients: "जुड़े हुए रोगियों को लोड नहीं किया जा सका", noAcceptedConnectedPatients: "इस देखभालकर्ता से कोई स्वीकृत रोगी नहीं जुड़ा है।", failedToLoadDashboardAnalytics: "डैशबोर्ड विश्लेषण लोड नहीं किया जा सका", unableToLoadPatientInformation: "रोगी की जानकारी लोड नहीं की जा सकी।", unableToUpdateAction: "कार्य बदला नहीं जा सका।", actionNotSaved: "कार्य माँगी गई स्थिति के साथ सहेजा नहीं गया।", progressChartRange: "प्रगति चार्ट की सीमा", sessionNumber: "सत्र {number}",
};
const caregiverDashboardTemplatesTelugu = {
  allRecommendedActionsHandled: "సూచించిన అన్ని చర్యలు పూర్తయ్యాయి. క్రమం తప్పకుండా పర్యవేక్షణ కొనసాగించండి.",
  insightNotEnoughData: "జ్ఞాన పనితీరును తెలుసుకోవడానికి ఇంకా తగిన సమాచారం లేదు.", insightNoCompletedActivities: "జ్ఞాన పనితీరును తెలుసుకోవడానికి ఇంకా తగిన పూర్తయిన కార్యకలాపాలు లేవు.", strongPerformance: "మంచి పనితీరు", needsSupport: "సహాయం అవసరం", needsFocus: "శ్రద్ధ అవసరం", insightStrongMessage: "పూర్తయిన జ్ఞాన కార్యకలాపాల్లో పనితీరు బాగుంది. పురోగతిని కొనసాగించడానికి క్రమం తప్పకుండా అభ్యాసం చేయండి.", insightNeedsSupportMessage: "{activity}లో పనితీరు ప్రస్తుతం {score}% ఉంది. అదనపు అభ్యాసం మరియు సంరక్షకుల సహాయం ఉపయోగకరంగా ఉండవచ్చు.", insightNeedsFocusMessage: "{activity}కు ప్రస్తుతం అదనపు అభ్యాసం ఎక్కువగా అవసరం; ఇతర పూర్తయిన కార్యకలాపాల్లో పనితీరు బాగుంది.", insightNeedsAttentionMessage: "కొన్ని జ్ఞాన కార్యకలాపాలు ఆశించిన స్థాయి కంటే తక్కువగా ఉన్నాయి. {activity}లో పనితీరు అత్యల్పంగా ఉంది; అదనపు అభ్యాసం అవసరం.", activityPerformanceNeedsAttention: "{activity} పనితీరుపై శ్రద్ధ అవసరం.", remindersMissed: "{count} గుర్తుచూపులు మిస్ అయ్యాయి.", overallStableMessage: "ఇటీవలి జ్ఞాన పనితీరు మరియు రోజువారీ దినచర్య పాటింపు స్థిరంగా ఉన్నాయి.", overallStableAction: "క్రమం తప్పకుండా జ్ఞాన కార్యకలాపాలు మరియు రోజువారీ దినచర్యలను కొనసాగించండి.", overallNeedsAttentionMessage: "ఇటీవలి కార్యకలాపం లేదా దినచర్య పాటింపులో సంరక్షకుల శ్రద్ధ అవసరమైన అంశాలు ఉన్నాయి.", overallNeedsAttentionAction: "తక్కువ పనితీరు ఉన్న కార్యకలాపాలను సమీక్షించి, సూచించిన జ్ఞాన కార్యకలాపానికి ప్రోత్సహించండి.", overallMonitorMessage: "ఇటీవలి కొన్ని అంశాల్లో మెరుగుదలకు అవకాశం ఉంది; వాటిని గమనించాలి.", overallMonitorAction: "క్రమం తప్పకుండా జ్ఞాన కార్యకలాపాలకు ప్రోత్సహించి, మిస్ అయిన గుర్తుచూపులను పరిశీలించండి.", trendContinueMessage: "స్పష్టమైన ధోరణి తెలుసుకోవడానికి కార్యకలాపాలను కొనసాగించండి.", trendImprovingMessage: "మునుపటి సెషన్‌లతో పోలిస్తే ఇటీవలి ఖచ్చితత్వం మెరుగవుతోంది.", trendDecliningMessage: "మునుపటి సెషన్‌లతో పోలిస్తే ఇటీవలి ఖచ్చితత్వం తగ్గింది.", trendStableMessage: "ఇటీవలి ఖచ్చితత్వం సాపేక్షంగా స్థిరంగా ఉంది.", trendNotEnoughData: "ధోరణిని తెలుసుకోవడానికి ఇటీవలి సమాచారం తగినంత లేదు.", needsMonitoring: "గమనిక అవసరం", generallyImproving: "సాధారణంగా మెరుగవుతోంది", generallyStable: "సాధారణంగా స్థిరంగా ఉంది", trendMultipleDecline: "అనేక జ్ఞాన కార్యకలాపాల్లో ఇటీవలి తగ్గుదల కనిపిస్తోంది; వాటిని దగ్గరగా గమనించాలి.", trendDecliningActivity: "{activity}లో ఇటీవలి తగ్గుదల కనిపిస్తోంది; గమనించాలి.", trendImprovingMultiple: "అనేక కార్యకలాపాల్లో ఇటీవలి జ్ఞాన పనితీరు మెరుగవుతోంది.", trendImprovingSome: "కొన్ని జ్ఞాన కార్యకలాపాల్లో పనితీరు మెరుగవుతోంది, ఇతర అంశాలు స్థిరంగా ఉన్నాయి.", trendStableAvailable: "అందుబాటులో ఉన్న కార్యకలాపాల్లో ఇటీవలి జ్ఞాన పనితీరు సాధారణంగా స్థిరంగా ఉంది.", performanceAlertTitle: "{activity} పనితీరు హెచ్చరిక", monitoringAlertTitle: "{activity}కు గమనిక అవసరం", performanceSupportMessage: "{activity}లో పనితీరు ప్రస్తుతం {score}% ఉంది. అదనపు సహాయం అవసరం కావచ్చు.", performanceCurrentMessage: "{activity}లో పనితీరు ప్రస్తుతం {score}% ఉంది.", encourageRoutineRecall: "క్రమం తప్పకుండా దినచర్య గుర్తింపు అభ్యాసానికి ప్రోత్సహించండి.", encouragePatternRecognition: "అదనపు నమూనా గుర్తింపు అభ్యాసానికి ప్రోత్సహించండి.", encourageObjectRecognition: "అదనపు వస్తు గుర్తింపు అభ్యాసానికి ప్రోత్సహించండి.", lowReminderAdherence: "గుర్తుచూపు పాటింపు తక్కువగా ఉంది", lowReminderMessage: "రోగి {count} గుర్తుచూపులను మిస్ అయ్యారు.", checkDailyRoutineAction: "రోజువారీ దినచర్యను పాటించడానికి రోగికి సహాయం అవసరమా అని చూడండి.", droppingReminderAdherence: "గుర్తుచూపు పాటింపు తగ్గుతోంది", reminderAdherenceCurrent: "గుర్తుచూపు పాటింపు ప్రస్తుతం {rate}% ఉంది.", followUpMissedReminders: "మిస్ అయిన గుర్తుచూపుల గురించి రోగితో మాట్లాడండి.", memoryAlert: "జ్ఞాపకశక్తి హెచ్చరిక", attentionAlert: "శ్రద్ధ హెచ్చరిక", reviewMemoryAction: "ఇటీవలి జ్ఞాపకశక్తి కార్యకలాపాన్ని సమీక్షించి, క్రమం తప్పకుండా అభ్యాసానికి ప్రోత్సహించండి.", reviewAttentionAction: "ఇటీవలి శ్రద్ధ కార్యకలాపాన్ని సమీక్షించి, క్రమం తప్పకుండా అభ్యాసానికి ప్రోత్సహించండి.", authenticationRequired: "గుర్తింపు నిర్ధారణ అవసరం.", failedToLoadConnectedPatients: "అనుసంధానమైన రోగులను లోడ్ చేయలేకపోయాము", noAcceptedConnectedPatients: "ఈ సంరక్షకులతో అనుసంధానమైన ఆమోదిత రోగులు లేరు.", failedToLoadDashboardAnalytics: "డ్యాష్‌బోర్డ్ విశ్లేషణను లోడ్ చేయలేకపోయాము", unableToLoadPatientInformation: "రోగి సమాచారాన్ని లోడ్ చేయలేకపోయాము.", unableToUpdateAction: "చర్యను నవీకరించలేకపోయాము.", actionNotSaved: "అభ్యర్థించిన స్థితితో చర్య సేవ్ కాలేదు.", progressChartRange: "పురోగతి చార్ట్ పరిధి", sessionNumber: "సెషన్ {number}",
};
const caregiverDashboardStatusEnglish = {
  monitor: "Monitor", declining: "Declining", high: "High", medium: "Medium", low: "Low", dismissed: "Dismissed", completedSessionsAvailable: "completed sessions available", cognitiveActivity: "Cognitive Activity",
};
const caregiverDashboardStatusHindi = {
  monitor: "निगरानी करें", declining: "गिरावट", high: "उच्च", medium: "मध्यम", low: "कम", dismissed: "हटाया गया", completedSessionsAvailable: "पूर्ण सत्र उपलब्ध हैं", cognitiveActivity: "संज्ञानात्मक गतिविधि",
};
const caregiverDashboardStatusTelugu = {
  monitor: "గమనించండి", declining: "తగ్గుతోంది", high: "అధికం", medium: "మధ్యస్థం", low: "తక్కువ", dismissed: "తొలగించబడింది", completedSessionsAvailable: "పూర్తయిన సెషన్‌లు అందుబాటులో ఉన్నాయి", cognitiveActivity: "జ్ఞాన కార్యకలాపం",
};
const caregiverDashboardActivityEnglish = {
  familyFamiliarity: "Family Familiarity",
};
const caregiverDashboardActivityHindi = {
  familyFamiliarity: "परिवार परिचय",
};
const caregiverDashboardActivityTelugu = {
  familyFamiliarity: "కుటుంబ పరిచయం",
};
const caregiverReportEnglish = {
  exportAnalysisPdf: "Export Analysis PDF", noActiveCognitiveOrReminderAlerts: "No active cognitive or reminder alerts.", noPendingCaregiverActions: "No pending caregiver actions.", overallProgressGraph: "Overall Progress Graph", graphAccuracyDescription: "Accuracy across the selected sessions.", availableSessions: "available sessions", recentSessions: "recent sessions", overallCognitivePerformanceGraph: "Overall cognitive performance graph", noCompletedSessionsForGraph: "No completed sessions are available for the progress graph.", patientAnalysis: "MindCare Patient Analysis", generated: "Generated", code: "Code", cognitiveOverview: "Cognitive Overview", insight: "Insight", activity: "Activity", performance: "Performance", recentTrend: "Recent trend", notAvailable: "Not available", dailyWellbeing: "Daily Wellbeing", noMoodCheckRecorded: "No mood check recorded", noReminderDataAvailable: "No reminder data available", activeAlerts: "Active Alerts", caregiverActionPlan: "Caregiver Action Plan", reportDisclaimer: "This report is generated from the patient's current MindCare dashboard data. It is for caregiver support and monitoring, not a medical diagnosis.", allowPopupsToExportPdf: "Please allow pop-ups to export the patient analysis as a PDF.", noCompletedSessions: "No completed sessions", prioritySuffix: "priority",
};
const caregiverReportHindi = {
  exportAnalysisPdf: "विश्लेषण PDF निर्यात करें", noActiveCognitiveOrReminderAlerts: "कोई सक्रिय संज्ञानात्मक या रिमाइंडर चेतावनी नहीं है।", noPendingCaregiverActions: "देखभालकर्ता के लिए कोई लंबित कार्य नहीं है।", overallProgressGraph: "कुल प्रगति ग्राफ", graphAccuracyDescription: "चुने गए सत्रों में सटीकता।", availableSessions: "उपलब्ध सत्र", recentSessions: "हाल के सत्र", overallCognitivePerformanceGraph: "कुल संज्ञानात्मक प्रदर्शन ग्राफ", noCompletedSessionsForGraph: "प्रगति ग्राफ के लिए कोई पूरा सत्र उपलब्ध नहीं है।", patientAnalysis: "MindCare रोगी विश्लेषण", generated: "बनाया गया", code: "कोड", cognitiveOverview: "संज्ञानात्मक सारांश", insight: "अंतर्दृष्टि", activity: "गतिविधि", performance: "प्रदर्शन", recentTrend: "हाल का रुझान", notAvailable: "उपलब्ध नहीं", dailyWellbeing: "दैनिक कल्याण", noMoodCheckRecorded: "कोई मनोदशा जाँच दर्ज नहीं है", noReminderDataAvailable: "रिमाइंडर की जानकारी उपलब्ध नहीं है", activeAlerts: "सक्रिय चेतावनियाँ", caregiverActionPlan: "देखभालकर्ता कार्य योजना", reportDisclaimer: "यह रिपोर्ट रोगी के वर्तमान MindCare डैशबोर्ड डेटा से बनाई गई है। यह देखभालकर्ता की सहायता और निगरानी के लिए है, चिकित्सकीय निदान के लिए नहीं।", allowPopupsToExportPdf: "रोगी विश्लेषण PDF निर्यात करने के लिए पॉप-अप की अनुमति दें।", noCompletedSessions: "कोई पूरा सत्र नहीं", prioritySuffix: "प्राथमिकता",
};
const caregiverReportTelugu = {
  exportAnalysisPdf: "విశ్లేషణ PDFను ఎగుమతి చేయండి", noActiveCognitiveOrReminderAlerts: "సక్రియ జ్ఞాన లేదా గుర్తుచూపు హెచ్చరికలు లేవు.", noPendingCaregiverActions: "సంరక్షకుల కోసం పెండింగ్ చర్యలు లేవు.", overallProgressGraph: "మొత్తం పురోగతి గ్రాఫ్", graphAccuracyDescription: "ఎంచుకున్న సెషన్‌లలో ఖచ్చితత్వం.", availableSessions: "అందుబాటులో ఉన్న సెషన్‌లు", recentSessions: "ఇటీవలి సెషన్‌లు", overallCognitivePerformanceGraph: "మొత్తం జ్ఞాన పనితీరు గ్రాఫ్", noCompletedSessionsForGraph: "పురోగతి గ్రాఫ్ కోసం పూర్తయిన సెషన్‌లు అందుబాటులో లేవు.", patientAnalysis: "MindCare రోగి విశ్లేషణ", generated: "సృష్టించిన సమయం", code: "కోడ్", cognitiveOverview: "జ్ఞాన సమీక్ష", insight: "అవగాహన", activity: "కార్యకలాపం", performance: "పనితీరు", recentTrend: "ఇటీవలి ధోరణి", notAvailable: "అందుబాటులో లేదు", dailyWellbeing: "రోజువారీ శ్రేయస్సు", noMoodCheckRecorded: "మానసిక స్థితి తనిఖీ నమోదు కాలేదు", noReminderDataAvailable: "గుర్తుచూపు సమాచారం అందుబాటులో లేదు", activeAlerts: "సక్రియ హెచ్చరికలు", caregiverActionPlan: "సంరక్షకుల కార్యాచరణ ప్రణాళిక", reportDisclaimer: "ఈ నివేదిక రోగి ప్రస్తుత MindCare డ్యాష్‌బోర్డ్ డేటా నుండి రూపొందించబడింది. ఇది సంరక్షకుల సహాయం మరియు పర్యవేక్షణ కోసం మాత్రమే; వైద్య నిర్ధారణ కాదు.", allowPopupsToExportPdf: "రోగి విశ్లేషణ PDFను ఎగుమతి చేయడానికి పాప్-అప్‌లను అనుమతించండి.", noCompletedSessions: "పూర్తయిన సెషన్‌లు లేవు", prioritySuffix: "ప్రాధాన్యత",
};
export const UI_LANGUAGES = Object.freeze(["en-IN", "te-IN", "hi-IN"]);

const languageAliases = Object.freeze({
  en: "en-IN", "en-in": "en-IN", "en-us": "en-IN", "en-gb": "en-IN",
  hi: "hi-IN", "hi-in": "hi-IN", te: "te-IN", "te-in": "te-IN",
});

export const normalizeUILanguage = (language) => {
  const normalized = String(language || "").trim().replace(/_/g, "-").toLowerCase();
  return Object.hasOwn(languageAliases, normalized) ? languageAliases[normalized] : "en-IN";
};

const caregiverConnectPatientEnglish = {
  connectPatientHelp: "Search using the patient's unique code, then send a secure connection request.",
  findPatient: "Find your patient",
  findPatientHelp: "Enter the Patient Code shared with you.",
  searchPatient: "Search Patient",
  privacyHelp: "The code helps protect the patient's privacy.",
  patientFound: "Patient Found",
  requestSent: "Request Sent",
  sendConnectionRequest: "Send Connection Request",
  searchResultHere: "Your search result will appear here",
  verifyPatient: "Verify the patient details before sending a request.",
  privateSecure: "Private and secure",
  privateSecureHelp: "Patient details are only shared after the patient accepts your request.",
  pleaseEnterPatientId: "Please enter a Patient ID.",
  patientNotFound: "Patient not found",
  failedToSendConnectionRequest: "Failed to send connection request",
  connectionRequestSentSuccessfully: "Connection request sent successfully.",
  patientCodeExample: "e.g. PAT-12345",
};

const caregiverConnectPatientHindi = {
  connectPatientHelp: "रोगी के विशिष्ट कोड से खोजें, फिर सुरक्षित संपर्क अनुरोध भेजें।",
  findPatient: "अपने रोगी को खोजें",
  findPatientHelp: "आपके साथ साझा किया गया रोगी कोड दर्ज करें।",
  searchPatient: "रोगी खोजें",
  privacyHelp: "यह कोड रोगी की गोपनीयता सुरक्षित रखने में मदद करता है।",
  patientFound: "रोगी मिल गया",
  requestSent: "अनुरोध भेजा गया",
  sendConnectionRequest: "संपर्क अनुरोध भेजें",
  searchResultHere: "आपका खोज परिणाम यहाँ दिखाई देगा",
  verifyPatient: "अनुरोध भेजने से पहले रोगी की जानकारी जाँच लें।",
  privateSecure: "निजी और सुरक्षित",
  privateSecureHelp: "रोगी की जानकारी तभी साझा होती है जब रोगी आपका अनुरोध स्वीकार करे।",
  pleaseEnterPatientId: "कृपया रोगी आईडी दर्ज करें।",
  patientNotFound: "रोगी नहीं मिला",
  failedToSendConnectionRequest: "संपर्क अनुरोध भेजा नहीं जा सका",
  connectionRequestSentSuccessfully: "संपर्क अनुरोध सफलतापूर्वक भेज दिया गया।",
  patientCodeExample: "उदा. PAT-12345",
};

const caregiverConnectPatientTelugu = {
  connectPatientHelp: "రోగి ప్రత్యేక కోడ్‌తో వెతికి, సురక్షిత కనెక్షన్ అభ్యర్థనను పంపండి.",
  findPatient: "మీ రోగిని కనుగొనండి",
  findPatientHelp: "మీతో పంచుకున్న రోగి కోడ్‌ను నమోదు చేయండి.",
  searchPatient: "రోగిని వెతకండి",
  privacyHelp: "ఈ కోడ్ రోగి గోప్యతను కాపాడటానికి సహాయపడుతుంది.",
  patientFound: "రోగి కనిపించారు",
  requestSent: "అభ్యర్థన పంపబడింది",
  sendConnectionRequest: "కనెక్షన్ అభ్యర్థన పంపండి",
  searchResultHere: "మీ శోధన ఫలితం ఇక్కడ కనిపిస్తుంది",
  verifyPatient: "అభ్యర్థన పంపే ముందు రోగి వివరాలను తనిఖీ చేయండి.",
  privateSecure: "గోప్యంగా మరియు సురక్షితంగా",
  privateSecureHelp: "రోగి మీ అభ్యర్థనను అంగీకరించిన తర్వాత మాత్రమే వారి వివరాలు పంచబడతాయి.",
  pleaseEnterPatientId: "దయచేసి రోగి ఐడీని నమోదు చేయండి.",
  patientNotFound: "రోగి కనిపించలేదు",
  failedToSendConnectionRequest: "కనెక్షన్ అభ్యర్థనను పంపలేకపోయాము",
  connectionRequestSentSuccessfully: "కనెక్షన్ అభ్యర్థన విజయవంతంగా పంపబడింది.",
  patientCodeExample: "ఉదా. PAT-12345",
};

Object.assign(caregiverDashboardEnglish, caregiverConnectPatientEnglish);
Object.assign(caregiverDashboardHindi, caregiverConnectPatientHindi);
Object.assign(caregiverDashboardTelugu, caregiverConnectPatientTelugu);

const caregiverEmergencyAlertsEnglish = {
  patientSafety: "Patient Safety",
  planIntro: "Plan, track and manage the patient’s daily care and activities.", tasksToday: "Today’s Tasks Completed", planDescription: "A simple plan for today’s care and engagement.", planOverview: "Care Plan Overview", startActivity: "Start Activity",
  adminIntro: "Engaging activities to support memory, attention and daily thinking skills.",
  adminAll: "All Activities",
  activitySettings: "Activity Settings",
  adminCustomize: "Customize the activity experience for {name}.",
  adminDifficulty: "Activity Difficulty",
  activityOverview: "Activity Overview",
  adminOverviewHelp: "Session totals and engagement for the selected activities.",
  completionRate: "Completion Rate",
  averageDuration: "Avg. Duration",
  adminRecent: "Latest mind activity sessions for {name}.",
  savedPeople: "Saved People",
  peopleHelp: "Add, review or update familiar people to support recognition activities.",
  reminderTypesAll: "All Types", scheduleFor: "Active reminders for {name}.", reminderFormHelp: "Add a reminder for medicine, hydration, activity or an appointment.",
  timeSpent: "Time spent (min:sec)",
  familyRisk: "My Loved Ones quiz risk level",
  sessionTrend: "Activity Trend",
  dailySessions: "Sessions recorded each day.",
  sessionShare: "Session count and share of total sessions.",
  dailyMindChoice: "Choose a time to enjoy this activity.",
  performanceIntro: "Track activity progress and cognitive engagement over time.",
  twoWeeks: "Last 14 Days",
  perfCompleted: "Activities Completed",
  perfTrend: "Cognitive Progress Trend",
  perfTrendHelp: "Activity accuracy over time.",
  perfGames: "Activity Performance",
  perfGamesHelp: "Accuracy across mind activities.",
  perfSummary: "Results of recent sessions.",
  perfRecent: "Recent Activity Sessions",
  perfRecentHelp: "Latest mind activity sessions.",
  perfPartial: "Partially Completed",
  perfSkipped: "Skipped",
  perfSessions: "Sessions",
  perfDate: "Date & Time",
  perfDuration: "Duration",
  perfResult: "Result",
  perfAction: "Action",
  perfDifference: "Change in percentage points from the previous period",
  perfRisk: "Risk Level",
  historyIntro: "View past activities, reminders and progress.",
  allRecords: "All History",
  historyGames: "Mind Activities",
  historySafety: "Safety Alerts",
  scheduledAlerts: "Scheduled notifications",
  doneSessions: "Completed sessions",
  wanderHistory: "Wandering & emergency alerts",
  monthNow: "This month",
  openAlerts: "Active alerts",
  recentRecords: "Recent History",
  historyGame: "Mind Activity",
  historyAlert: "Safety Alert",
  openRecord: "View Details",
  gameSummary: "Activity Summary",
  gameReportHelp: "See detailed performance across all mind activities.",
  logReportHelp: "View past reminders and their completion status.",
  gameReport: "View Activity Report",
  logReport: "View Reminder Report",
  alertLoadError: "Safety alerts could not be loaded.",
  avgResult: "Average score",
  emptyRecords: "No records for these filters.",
  safetyIntro: "Keep your loved one safe with real-time location and wandering alerts.",
  zoneIntro: "Get notified when the patient moves outside the safe zone.",
  zoneLocation: "Safe Zone Location",
  monitorZone: "Safe Zone Monitoring",
  recentWandering: "Recent Wandering Alerts",
  anyDate: "All Dates",
  weekRange: "Last 7 Days",
  monthRange: "Last 30 Days",
  anyStatus: "All Alerts",
  noMatches: "No matching alerts.",
  alertMinutes: "Alert duration · {count} min",
  emergencyAlerts: "Wandering & Emergency Alerts",
  alertsNeedAttention: "alerts need attention.",
  alertsNeedAttentionCount: "{count} alerts need attention.",
  showAllAlertsCount: "Show all {count} alerts",
  noActiveAlerts: "No active wandering alerts.",
  notificationsEnabled: "Notifications enabled",
  enableNotifications: "Enable emergency notifications",
  sendTestNotification: "Send test notification",
  enableSafeZone: "Enable safe-zone monitoring",
  latitude: "Latitude",
  longitude: "Longitude",
  radiusMetres: "Radius (m)",
  saving: "Saving…",
  saveSafeZone: "Save safe zone",
  wanderingAlert: "Wandering Alert",
  lastKnown: "Last known location",
  directions: "Directions",
  acknowledge: "Acknowledge",
  resolve: "Resolve",
  alerts: "alerts",
  distanceKilometersOutside: "{distance} km outside",
  distanceMetersOutside: "{distance} m outside",
  unableToSaveSafeZone: "Unable to save safe zone",
  safeZoneActive: "Safe zone is active.",
  safeZoneMonitoringOff: "Safe zone is saved but monitoring is off.",
  emergencyNotificationsEnabled: "Emergency notifications are enabled on this device.",
  notificationPermissionBrowserSettings: "Notification permission was not granted. Enable it in browser or app settings.",
  notificationPermissionAndroidSettings: "Notification permission was not granted. Enable it in Android app settings.",
  testEmergencyNotificationSent: "Test emergency notification sent. Check the notification shade.",
  testNotificationNotSent: "Test notification could not be sent.",
  activeAlert: "Active",
  acknowledged: "Acknowledged",
  resolved: "Resolved",
};

const caregiverEmergencyAlertsHindi = {
  patientSafety: "रोगी सुरक्षा",
  planIntro: "मरीज़ की दैनिक देखभाल और गतिविधियों की योजना और प्रगति देखें।", tasksToday: "आज के पूरे हुए कार्य", planDescription: "आज की देखभाल और गतिविधियों की योजना।", planOverview: "देखभाल योजना का सारांश", startActivity: "गतिविधि शुरू करें",
  adminIntro: "याददाश्त, ध्यान और रोज़मर्रा की सोच के लिए गतिविधियाँ।",
  adminAll: "सभी गतिविधियाँ",
  activitySettings: "गतिविधि सेटिंग्स",
  adminCustomize: "{name} के लिए गतिविधियाँ अनुकूलित करें।",
  adminDifficulty: "कठिनाई स्तर",
  activityOverview: "गतिविधि अवलोकन",
  adminOverviewHelp: "चुनी गई गतिविधियों में सत्र और भागीदारी।",
  completionRate: "पूर्णता दर",
  averageDuration: "औसत अवधि",
  adminRecent: "{name} के हाल के गतिविधि सत्र।",
  savedPeople: "सहेजे गए लोग",
  peopleHelp: "पहचान अभ्यास के लिए परिचित लोगों की जानकारी जोड़ें या बदलें।",
  reminderTypesAll: "सभी प्रकार", scheduleFor: "{name} के लिए सक्रिय अनुस्मारक।", reminderFormHelp: "दवा, पानी, गतिविधि या अपॉइंटमेंट का अनुस्मारक जोड़ें।",
  timeSpent: "समय (मिनट:सेकंड)",
  familyRisk: "मेरे प्रियजन प्रश्नोत्तरी जोखिम स्तर",
  sessionTrend: "गतिविधि रुझान",
  dailySessions: "हर दिन दर्ज सत्र।",
  sessionShare: "सत्रों की संख्या और कुल में हिस्सा।",
  dailyMindChoice: "इस गतिविधि के लिए समय चुनें।",
  performanceIntro: "समय के साथ गतिविधियों में प्रगति और भागीदारी देखें।",
  twoWeeks: "पिछले 14 दिन",
  perfCompleted: "पूर्ण गतिविधियाँ",
  perfTrend: "संज्ञानात्मक प्रगति",
  perfTrendHelp: "समय के साथ गतिविधियों की सटीकता।",
  perfGames: "गतिविधि प्रदर्शन",
  perfGamesHelp: "मानसिक गतिविधियों की सटीकता।",
  perfSummary: "हाल के सत्रों के परिणाम।",
  perfRecent: "हाल के गतिविधि सत्र",
  perfRecentHelp: "नवीनतम मानसिक गतिविधियाँ।",
  perfPartial: "आंशिक रूप से पूर्ण",
  perfSkipped: "छोड़े गए",
  perfSessions: "सत्र",
  perfDate: "दिनांक और समय",
  perfDuration: "अवधि",
  perfResult: "परिणाम",
  perfAction: "कार्रवाई",
  perfDifference: "पिछली अवधि से प्रतिशत अंकों में बदलाव",
  perfRisk: "जोखिम स्तर",
  historyIntro: "पिछली गतिविधियाँ, अनुस्मारक और प्रगति देखें।",
  allRecords: "पूरा इतिहास",
  historyGames: "मानसिक गतिविधियाँ",
  historySafety: "सुरक्षा चेतावनियाँ",
  scheduledAlerts: "निर्धारित सूचनाएँ",
  doneSessions: "पूरे हुए सत्र",
  wanderHistory: "भटकने और आपातकाल की चेतावनियाँ",
  monthNow: "इस महीने",
  openAlerts: "सक्रिय चेतावनियाँ",
  recentRecords: "हाल का इतिहास",
  historyGame: "मानसिक गतिविधि",
  historyAlert: "सुरक्षा चेतावनी",
  openRecord: "विवरण देखें",
  gameSummary: "गतिविधि सारांश",
  gameReportHelp: "सभी मानसिक गतिविधियों का प्रदर्शन देखें।",
  logReportHelp: "पिछले अनुस्मारक और उनकी स्थिति देखें।",
  gameReport: "गतिविधि रिपोर्ट देखें",
  logReport: "अनुस्मारक रिपोर्ट देखें",
  alertLoadError: "सुरक्षा चेतावनियाँ लोड नहीं हो सकीं।",
  avgResult: "औसत अंक",
  emptyRecords: "इन फ़िल्टर के लिए कोई रिकॉर्ड नहीं है।",
  safetyIntro: "स्थान और भटकने की चेतावनियों से अपने प्रियजन को सुरक्षित रखें।",
  zoneIntro: "मरीज़ के सुरक्षित क्षेत्र से बाहर जाने पर सूचना पाएँ।",
  zoneLocation: "सुरक्षित स्थान",
  monitorZone: "सुरक्षित क्षेत्र की निगरानी",
  recentWandering: "हाल की चेतावनियाँ",
  anyDate: "सभी दिन",
  weekRange: "पिछले 7 दिन",
  monthRange: "पिछले 30 दिन",
  anyStatus: "सभी चेतावनियाँ",
  noMatches: "कोई चेतावनी नहीं मिली।",
  alertMinutes: "अवधि · {count} मिनट",
  emergencyAlerts: "भटकने और आपातकालीन चेतावनियाँ",
  alertsNeedAttention: "चेतावनियों पर ध्यान देने की आवश्यकता है।",
  alertsNeedAttentionCount: "{count} चेतावनियों पर ध्यान देने की आवश्यकता है।",
  showAllAlertsCount: "सभी {count} चेतावनियाँ दिखाएँ",
  noActiveAlerts: "अभी कोई सक्रिय भटकने की चेतावनी नहीं है।",
  notificationsEnabled: "सूचनाएँ सक्षम हैं",
  enableNotifications: "आपातकालीन सूचनाएँ सक्षम करें",
  sendTestNotification: "परीक्षण सूचना भेजें",
  enableSafeZone: "सुरक्षित क्षेत्र की निगरानी सक्षम करें",
  latitude: "अक्षांश",
  longitude: "देशांतर",
  radiusMetres: "दायरा (मीटर)",
  saving: "सहेजा जा रहा है…",
  saveSafeZone: "सुरक्षित क्षेत्र सहेजें",
  wanderingAlert: "भटकने की चेतावनी",
  lastKnown: "अंतिम ज्ञात स्थान",
  directions: "दिशाएँ",
  acknowledge: "देख लिया",
  resolve: "समाधान करें",
  alerts: "चेतावनियाँ",
  distanceKilometersOutside: "{distance} किमी क्षेत्र से बाहर",
  distanceMetersOutside: "{distance} मीटर क्षेत्र से बाहर",
  unableToSaveSafeZone: "सुरक्षित क्षेत्र सहेजा नहीं जा सका",
  safeZoneActive: "सुरक्षित क्षेत्र सक्रिय है।",
  safeZoneMonitoringOff: "सुरक्षित क्षेत्र सहेज दिया गया है, लेकिन निगरानी बंद है।",
  emergencyNotificationsEnabled: "इस उपकरण पर आपातकालीन सूचनाएँ सक्षम हैं।",
  notificationPermissionBrowserSettings: "सूचना की अनुमति नहीं दी गई। इसे ब्राउज़र या ऐप की सेटिंग में सक्षम करें।",
  notificationPermissionAndroidSettings: "सूचना की अनुमति नहीं दी गई। इसे Android ऐप की सेटिंग में सक्षम करें।",
  testEmergencyNotificationSent: "परीक्षण आपातकालीन सूचना भेज दी गई है। सूचना पैनल देखें।",
  testNotificationNotSent: "परीक्षण सूचना भेजी नहीं जा सकी।",
  activeAlert: "सक्रिय",
  acknowledged: "देख लिया गया",
  resolved: "समाधान हो गया",
};

const caregiverEmergencyAlertsTelugu = {
  patientSafety: "రోగి భద్రత",
  planIntro: "రోగి రోజువారీ సంరక్షణ, కార్యకలాపాలను ప్లాన్ చేసి గమనించండి.", tasksToday: "ఈ రోజు పూర్తయిన పనులు", planDescription: "ఈ రోజు సంరక్షణ, కార్యకలాపాల ప్రణాళిక.", planOverview: "సంరక్షణ ప్రణాళిక సారాంశం", startActivity: "కార్యకలాపం ప్రారంభించండి",
  adminIntro: "జ్ఞాపకశక్తి, ఏకాగ్రత, రోజువారీ ఆలోచనకు తోడ్పడే కార్యకలాపాలు.",
  adminAll: "అన్ని కార్యకలాపాలు",
  activitySettings: "కార్యకలాప సెట్టింగ్‌లు",
  adminCustomize: "{name} కోసం కార్యకలాపాలను అనుకూలీకరించండి.",
  adminDifficulty: "కష్టతర స్థాయి",
  activityOverview: "కార్యకలాపాల సారాంశం",
  adminOverviewHelp: "ఎంచుకున్న కార్యకలాపాల సెషన్లు, భాగస్వామ్యం.",
  completionRate: "పూర్తి శాతం",
  averageDuration: "సగటు వ్యవధి",
  adminRecent: "{name} కోసం ఇటీవలి కార్యకలాపాలు.",
  savedPeople: "సేవ్ చేసిన వ్యక్తులు",
  peopleHelp: "గుర్తింపు సాధన కోసం పరిచయస్తుల వివరాలు జోడించండి లేదా మార్చండి.",
  reminderTypesAll: "అన్ని రకాలు", scheduleFor: "{name} కోసం క్రియాశీల రిమైండర్లు.", reminderFormHelp: "మందులు, నీరు, కార్యకలాపం లేదా అపాయింట్‌మెంట్ కోసం రిమైండర్ జోడించండి.",
  timeSpent: "సమయం (నిమి:సె)",
  familyRisk: "నా ఆత్మీయులు క్విజ్ ప్రమాద స్థాయి",
  sessionTrend: "కార్యకలాపాల ధోరణి",
  dailySessions: "రోజువారీ సెషన్లు.",
  sessionShare: "సెషన్ల సంఖ్య, మొత్తం సెషన్లలో వాటా.",
  dailyMindChoice: "ఈ కార్యకలాపానికి సమయం ఎంచుకోండి.",
  performanceIntro: "కార్యకలాపాల్లో పురోగతి, భాగస్వామ్యం గమనించండి.",
  twoWeeks: "గత 14 రోజులు",
  perfCompleted: "పూర్తయిన కార్యకలాపాలు",
  perfTrend: "అభిజ్ఞా పురోగతి",
  perfTrendHelp: "కాలక్రమంలో ఖచ్చితత్వం.",
  perfGames: "కార్యకలాపాల పనితీరు",
  perfGamesHelp: "మానసిక కార్యకలాపాల్లో ఖచ్చితత్వం.",
  perfSummary: "ఇటీవలి సెషన్ల ఫలితాలు.",
  perfRecent: "ఇటీవలి సెషన్లు",
  perfRecentHelp: "తాజా మానసిక కార్యకలాపాలు.",
  perfPartial: "పాక్షికంగా పూర్తి",
  perfSkipped: "దాటవేసినవి",
  perfSessions: "సెషన్లు",
  perfDate: "తేదీ, సమయం",
  perfDuration: "వ్యవధి",
  perfResult: "ఫలితం",
  perfAction: "చర్య",
  perfDifference: "గత వ్యవధితో పోలిస్తే శాతం పాయింట్లలో మార్పు",
  perfRisk: "ప్రమాద స్థాయి",
  historyIntro: "గత కార్యకలాపాలు, రిమైండర్లు, పురోగతి చూడండి.",
  allRecords: "మొత్తం చరిత్ర",
  historyGames: "మానసిక కార్యకలాపాలు",
  historySafety: "భద్రతా హెచ్చరికలు",
  scheduledAlerts: "షెడ్యూల్ చేసిన నోటిఫికేషన్లు",
  doneSessions: "పూర్తయిన సెషన్లు",
  wanderHistory: "తిరుగుడు, అత్యవసర హెచ్చరికలు",
  monthNow: "ఈ నెల",
  openAlerts: "క్రియాశీల హెచ్చరికలు",
  recentRecords: "ఇటీవలి చరిత్ర",
  historyGame: "మానసిక కార్యకలాపం",
  historyAlert: "భద్రతా హెచ్చరిక",
  openRecord: "వివరాలు చూడండి",
  gameSummary: "కార్యకలాపాల సారాంశం",
  gameReportHelp: "అన్ని మానసిక కార్యకలాపాల పనితీరు చూడండి.",
  logReportHelp: "గత రిమైండర్లు, వాటి స్థితి చూడండి.",
  gameReport: "కార్యకలాపాల నివేదిక చూడండి",
  logReport: "రిమైండర్ నివేదిక చూడండి",
  alertLoadError: "భద్రతా హెచ్చరికలు లోడ్ కాలేదు.",
  avgResult: "సగటు స్కోరు",
  emptyRecords: "ఈ ఫిల్టర్‌లకు రికార్డులు లేవు.",
  safetyIntro: "స్థానం, తిరుగుడు హెచ్చరికలతో మీ ఆత్మీయులను సురక్షితంగా ఉంచండి.",
  zoneIntro: "రోగి సురక్షిత ప్రాంతం దాటితే సమాచారం పొందండి.",
  zoneLocation: "సురక్షిత స్థానం",
  monitorZone: "సురక్షిత ప్రాంత పర్యవేక్షణ",
  recentWandering: "ఇటీవలి హెచ్చరికలు",
  anyDate: "అన్ని తేదీలు",
  weekRange: "గత 7 రోజులు",
  monthRange: "గత 30 రోజులు",
  anyStatus: "అన్ని హెచ్చరికలు",
  noMatches: "హెచ్చరికలు లేవు.",
  alertMinutes: "వ్యవధి · {count} నిమి",
  emergencyAlerts: "తిరుగుడు మరియు అత్యవసర హెచ్చరికలు",
  alertsNeedAttention: "హెచ్చరికలకు శ్రద్ధ అవసరం.",
  alertsNeedAttentionCount: "{count} హెచ్చరికలకు శ్రద్ధ అవసరం.",
  showAllAlertsCount: "మొత్తం {count} హెచ్చరికలను చూపండి",
  noActiveAlerts: "ప్రస్తుతం క్రియాశీల తిరుగుడు హెచ్చరికలు లేవు.",
  notificationsEnabled: "నోటిఫికేషన్లు ప్రారంభించబడ్డాయి",
  enableNotifications: "అత్యవసర నోటిఫికేషన్లను ప్రారంభించండి",
  sendTestNotification: "పరీక్ష నోటిఫికేషన్ పంపండి",
  enableSafeZone: "సురక్షిత ప్రాంత పర్యవేక్షణను ప్రారంభించండి",
  latitude: "అక్షాంశం",
  longitude: "రేఖాంశం",
  radiusMetres: "వ్యాసార్థం (మీ)",
  saving: "సేవ్ అవుతోంది…",
  saveSafeZone: "సురక్షిత ప్రాంతాన్ని సేవ్ చేయండి",
  wanderingAlert: "తిరుగుడు హెచ్చరిక",
  lastKnown: "చివరిగా తెలిసిన స్థానం",
  directions: "దిశలు",
  acknowledge: "చూశాను",
  resolve: "పరిష్కరించండి",
  alerts: "హెచ్చరికలు",
  distanceKilometersOutside: "ప్రాంతం వెలుపల {distance} కిమీ",
  distanceMetersOutside: "ప్రాంతం వెలుపల {distance} మీటర్లు",
  unableToSaveSafeZone: "సురక్షిత ప్రాంతాన్ని సేవ్ చేయలేకపోయాము",
  safeZoneActive: "సురక్షిత ప్రాంతం క్రియాశీలంగా ఉంది.",
  safeZoneMonitoringOff: "సురక్షిత ప్రాంతం సేవ్ అయింది, కానీ పర్యవేక్షణ నిలిపివేయబడింది.",
  emergencyNotificationsEnabled: "ఈ పరికరంలో అత్యవసర నోటిఫికేషన్లు ప్రారంభించబడ్డాయి.",
  notificationPermissionBrowserSettings: "నోటిఫికేషన్ అనుమతి ఇవ్వబడలేదు. బ్రౌజర్ లేదా యాప్ సెట్టింగ్‌లలో దీన్ని ప్రారంభించండి.",
  notificationPermissionAndroidSettings: "నోటిఫికేషన్ అనుమతి ఇవ్వబడలేదు. Android యాప్ సెట్టింగ్‌లలో దీన్ని ప్రారంభించండి.",
  testEmergencyNotificationSent: "పరీక్ష అత్యవసర నోటిఫికేషన్ పంపబడింది. నోటిఫికేషన్ ప్యానెల్‌ను చూడండి.",
  testNotificationNotSent: "పరీక్ష నోటిఫికేషన్ పంపలేకపోయాము.",
  activeAlert: "క్రియాశీలం",
  acknowledged: "చూసినట్లు గుర్తించబడింది",
  resolved: "పరిష్కరించబడింది",
};

Object.assign(caregiverDashboardEnglish, caregiverEmergencyAlertsEnglish);
Object.assign(caregiverDashboardHindi, caregiverEmergencyAlertsHindi);
Object.assign(caregiverDashboardTelugu, caregiverEmergencyAlertsTelugu);

const emergencyAlertMapEnglish = {
  patientReachedSafeZone: "Patient reached the safe zone",
  navigationInProgress: "Navigation in progress",
  recoveryRouteReady: "Recovery route ready",
  latestLocationInsideSafeZone: "The latest patient location is inside the configured safe zone.",
  distanceRemainingToSafeZone: "{distance} m remaining to the safe zone",
  expandMap: "Expand map",
  stopNavigation: "Stop navigation",
  startNavigation: "Start navigation",
  closeFullScreenMap: "Close full-screen map",
  recoveryNavigation: "Recovery Navigation",
  routePreview: "Route preview",
  patientLastKnownLocation: "Patient's last known location",
  destination: "Destination",
  configuredSafeZone: "Configured safe zone",
  patientInsideSafeZone: "Patient is inside the safe zone",
  distanceToDestination: "{distance} m to destination",
  mapSafeZoneToLastKnownLocation: "Map from the patient's safe zone to last known location",
  destinationSafeZone: "Destination: safe zone",
  startPatientLocation: "Start: patient location",
  safeZone: "Safe zone",
};

const emergencyAlertMapHindi = {
  patientReachedSafeZone: "रोगी सुरक्षित क्षेत्र में पहुँच गया है",
  navigationInProgress: "मार्गदर्शन जारी है",
  recoveryRouteReady: "वापसी का मार्ग तैयार है",
  latestLocationInsideSafeZone: "रोगी का नवीनतम स्थान निर्धारित सुरक्षित क्षेत्र के भीतर है।",
  distanceRemainingToSafeZone: "सुरक्षित क्षेत्र तक {distance} मीटर बाकी",
  expandMap: "मानचित्र बड़ा करें",
  stopNavigation: "मार्गदर्शन रोकें",
  startNavigation: "मार्गदर्शन शुरू करें",
  closeFullScreenMap: "पूर्ण-स्क्रीन मानचित्र बंद करें",
  recoveryNavigation: "वापसी मार्गदर्शन",
  routePreview: "मार्ग का पूर्वावलोकन",
  patientLastKnownLocation: "रोगी का अंतिम ज्ञात स्थान",
  destination: "गंतव्य",
  configuredSafeZone: "निर्धारित सुरक्षित क्षेत्र",
  patientInsideSafeZone: "रोगी सुरक्षित क्षेत्र के भीतर है",
  distanceToDestination: "गंतव्य तक {distance} मीटर",
  mapSafeZoneToLastKnownLocation: "रोगी के सुरक्षित क्षेत्र से अंतिम ज्ञात स्थान तक का मानचित्र",
  destinationSafeZone: "गंतव्य: सुरक्षित क्षेत्र",
  startPatientLocation: "शुरुआत: रोगी का स्थान",
  safeZone: "सुरक्षित क्षेत्र",
};

const emergencyAlertMapTelugu = {
  patientReachedSafeZone: "రోగి సురక్షిత ప్రాంతానికి చేరుకున్నారు",
  navigationInProgress: "మార్గదర్శనం కొనసాగుతోంది",
  recoveryRouteReady: "తిరిగి చేరే మార్గం సిద్ధంగా ఉంది",
  latestLocationInsideSafeZone: "రోగి చివరిగా ఉన్న స్థానం నిర్ణయించిన సురక్షిత ప్రాంతంలోనే ఉంది.",
  distanceRemainingToSafeZone: "సురక్షిత ప్రాంతానికి ఇంకా {distance} మీటర్లు",
  expandMap: "మ్యాప్‌ను విస్తరించండి",
  stopNavigation: "మార్గదర్శనం ఆపండి",
  startNavigation: "మార్గదర్శనం ప్రారంభించండి",
  closeFullScreenMap: "పూర్తి స్క్రీన్ మ్యాప్‌ను మూసివేయండి",
  recoveryNavigation: "తిరిగి చేరే మార్గదర్శనం",
  routePreview: "మార్గం ముందస్తు వీక్షణ",
  patientLastKnownLocation: "రోగి చివరిగా తెలిసిన స్థానం",
  destination: "గమ్యం",
  configuredSafeZone: "నిర్ణయించిన సురక్షిత ప్రాంతం",
  patientInsideSafeZone: "రోగి సురక్షిత ప్రాంతంలో ఉన్నారు",
  distanceToDestination: "గమ్యానికి {distance} మీటర్లు",
  mapSafeZoneToLastKnownLocation: "రోగి సురక్షిత ప్రాంతం నుండి చివరిగా తెలిసిన స్థానం వరకు మ్యాప్",
  destinationSafeZone: "గమ్యం: సురక్షిత ప్రాంతం",
  startPatientLocation: "ప్రారంభం: రోగి స్థానం",
  safeZone: "సురక్షిత ప్రాంతం",
};

Object.assign(caregiverDashboardEnglish, emergencyAlertMapEnglish);
Object.assign(caregiverDashboardHindi, emergencyAlertMapHindi);
Object.assign(caregiverDashboardTelugu, emergencyAlertMapTelugu);

const familiarPeopleManagerEnglish = {
  familiarPeopleTraining: "Familiar people training",
  familiarPeopleDescription: "Add, review, or update a name and photo for this patient. Photos are private to their connected care team and patient account.",
  personName: "Person's name",
  personPhoto: "Person's photo",
  adding: "Adding…",
  addPerson: "Add person",
  familiarPeopleImageHelp: "Use a clear JPEG, PNG, or WebP image up to 5 MB. Select Edit to change a saved name or photo.",
  couldNotLoadFamiliarPeople: "Could not load familiar people",
  couldNotAddFamiliarPerson: "Could not add familiar person",
  familiarPersonAdded: "Familiar person added. The patient can now train with this photo.",
  couldNotUpdateFamiliarPerson: "Could not update familiar person",
  familiarPersonUpdated: "Familiar person updated.",
  confirmRemoveFamiliarPerson: "Remove this familiar person from training?",
  couldNotRemoveFamiliarPerson: "Could not remove familiar person",
  photoOfPerson: "Photo of {name}",
  nameForPerson: "Name for {name}",
  replacementPhotoForPerson: "Replacement photo for {name}",
  person: "Person",
  noFamiliarPeopleAdded: "No familiar people added yet.",
  showAllPeople: "Show all {count} people",
};

const familiarPeopleManagerHindi = {
  familiarPeopleTraining: "परिचित लोगों का प्रशिक्षण",
  familiarPeopleDescription: "इस रोगी के लिए नाम और फोटो जोड़ें, देखें या बदलें। फोटो केवल उनकी जुड़ी देखभाल टीम और रोगी खाते के लिए निजी हैं।",
  personName: "व्यक्ति का नाम",
  personPhoto: "व्यक्ति का फोटो",
  adding: "जोड़ा जा रहा है…",
  addPerson: "व्यक्ति जोड़ें",
  familiarPeopleImageHelp: "5 MB तक की साफ़ JPEG, PNG या WebP छवि चुनें। सहेजा हुआ नाम या फोटो बदलने के लिए बदलें चुनें।",
  couldNotLoadFamiliarPeople: "परिचित लोगों को लोड नहीं किया जा सका",
  couldNotAddFamiliarPerson: "परिचित व्यक्ति को जोड़ा नहीं जा सका",
  familiarPersonAdded: "परिचित व्यक्ति जोड़ दिया गया है। रोगी अब इस फोटो से प्रशिक्षण कर सकता है।",
  couldNotUpdateFamiliarPerson: "परिचित व्यक्ति को बदला नहीं जा सका",
  familiarPersonUpdated: "परिचित व्यक्ति की जानकारी बदल दी गई है।",
  confirmRemoveFamiliarPerson: "क्या इस परिचित व्यक्ति को प्रशिक्षण से हटाना है?",
  couldNotRemoveFamiliarPerson: "परिचित व्यक्ति को हटाया नहीं जा सका",
  photoOfPerson: "{name} का फोटो",
  nameForPerson: "{name} का नाम",
  replacementPhotoForPerson: "{name} के लिए नया फोटो",
  person: "व्यक्ति",
  noFamiliarPeopleAdded: "अभी कोई परिचित व्यक्ति नहीं जोड़ा गया है।",
  showAllPeople: "सभी {count} लोगों को दिखाएँ",
};

const familiarPeopleManagerTelugu = {
  familiarPeopleTraining: "పరిచయమైన వ్యక్తుల శిక్షణ",
  familiarPeopleDescription: "ఈ రోగి కోసం పేరు మరియు ఫోటోను జోడించండి, చూడండి లేదా మార్చండి. ఫోటోలు వారి అనుసంధాన సంరక్షణ బృందం మరియు రోగి ఖాతాకు మాత్రమే వ్యక్తిగతం.",
  personName: "వ్యక్తి పేరు",
  personPhoto: "వ్యక్తి ఫోటో",
  adding: "జోడిస్తోంది…",
  addPerson: "వ్యక్తిని జోడించండి",
  familiarPeopleImageHelp: "5 MB వరకు స్పష్టమైన JPEG, PNG లేదా WebP చిత్రాన్ని ఉపయోగించండి. సేవ్ చేసిన పేరు లేదా ఫోటో మార్చడానికి సవరించండి ఎంచుకోండి.",
  couldNotLoadFamiliarPeople: "పరిచయమైన వ్యక్తులను లోడ్ చేయలేకపోయాము",
  couldNotAddFamiliarPerson: "పరిచయమైన వ్యక్తిని జోడించలేకపోయాము",
  familiarPersonAdded: "పరిచయమైన వ్యక్తిని జోడించాము. రోగి ఇప్పుడు ఈ ఫోటోతో శిక్షణ పొందవచ్చు.",
  couldNotUpdateFamiliarPerson: "పరిచయమైన వ్యక్తి వివరాలను నవీకరించలేకపోయాము",
  familiarPersonUpdated: "పరిచయమైన వ్యక్తి వివరాలను నవీకరించాము.",
  confirmRemoveFamiliarPerson: "ఈ పరిచయమైన వ్యక్తిని శిక్షణ నుండి తొలగించాలా?",
  couldNotRemoveFamiliarPerson: "పరిచయమైన వ్యక్తిని తొలగించలేకపోయాము",
  photoOfPerson: "{name} ఫోటో",
  nameForPerson: "{name} పేరు",
  replacementPhotoForPerson: "{name} కోసం కొత్త ఫోటో",
  person: "వ్యక్తి",
  noFamiliarPeopleAdded: "ఇంకా పరిచయమైన వ్యక్తులను జోడించలేదు.",
  showAllPeople: "మొత్తం {count} మందిని చూపండి",
};

Object.assign(caregiverDashboardEnglish, familiarPeopleManagerEnglish);
Object.assign(caregiverDashboardHindi, familiarPeopleManagerHindi);
Object.assign(caregiverDashboardTelugu, familiarPeopleManagerTelugu);

const appHomeEnglish = {
  appHomeTitle: "Remember. Engage. Connect.", appHomeDescription: "A simple cognitive companion designed to help you stay engaged, remember daily activities, and stay connected.", patientGreeting: "Hi, {name}!", greetingFallbackName: "there", welcomeBackGoodDay: "Welcome back. Let's make today a good day.", patientCodeLabel: "Your patient code", patientCodeHelp: "Share this code with your caregiver to connect.", patientCodeUnavailable: "Patient code unavailable", cognitiveActivities: "Cognitive activities", memoryActivityShort: "Memory", activityShort: "Activity", attentionActivityShort: "Attention", dailyRoutineShort: "Daily routine", recallShort: "Recall", patternShort: "Pattern", recognitionShort: "Recognition", objectShort: "Object", wellbeingDailySupport: "Well-being & daily support", moodCheckIn: "Mood check-in", appElderConnect: "Elder Connect", appFamily: "Family", appFamiliarity: "Familiarity", caregiverHomeDescription: "Monitor patient activities, cognitive performance, progress, alerts, and recommendations.", openCaregiverDashboard: "Open Caregiver Dashboard", caregiverDashboardDescription: "View patient insights, performance trends and daily summaries.", connectPatientHome: "Connect Patient", connectPatientHomeDescription: "Enter patient code and send connection request.", managePatientRemindersHome: "Manage Patient Reminders", managePatientRemindersHomeDescription: "Create, edit and manage reminders for your patient.", signOutCaregiverAccount: "Sign out from your caregiver account.",
};
const appHomeHindi = {
  appHomeTitle: "याद रखें। सक्रिय रहें। जुड़े रहें।", appHomeDescription: "एक सरल संज्ञानात्मक साथी, जो आपको सक्रिय रहने, दैनिक गतिविधियाँ याद रखने और जुड़े रहने में मदद करता है।", patientGreeting: "नमस्ते, {name}!", greetingFallbackName: "वहाँ", welcomeBackGoodDay: "फिर से स्वागत है। आइए आज का दिन अच्छा बनाएं।", patientCodeLabel: "आपका रोगी कोड", patientCodeHelp: "जुड़ने के लिए यह कोड अपने देखभालकर्ता के साथ साझा करें।", patientCodeUnavailable: "रोगी कोड उपलब्ध नहीं है", cognitiveActivities: "संज्ञानात्मक गतिविधियाँ", memoryActivityShort: "स्मृति", activityShort: "गतिविधि", attentionActivityShort: "ध्यान", dailyRoutineShort: "दैनिक दिनचर्या", recallShort: "याद करें", patternShort: "पैटर्न", recognitionShort: "पहचान", objectShort: "वस्तु", wellbeingDailySupport: "स्वस्थता और दैनिक सहायता", moodCheckIn: "मनोदशा जाँच", appElderConnect: "वरिष्ठ संपर्क", appFamily: "पारिवारिक", appFamiliarity: "परिचय", caregiverHomeDescription: "रोगी गतिविधियों, संज्ञानात्मक प्रदर्शन, प्रगति, चेतावनियों और सुझावों पर नज़र रखें।", openCaregiverDashboard: "देखभालकर्ता डैशबोर्ड खोलें", caregiverDashboardDescription: "रोगी की जानकारी, प्रदर्शन रुझान और दैनिक सारांश देखें।", connectPatientHome: "रोगी से जुड़ें", connectPatientHomeDescription: "रोगी कोड लिखें और कनेक्शन अनुरोध भेजें।", managePatientRemindersHome: "रोगी रिमाइंडर प्रबंधित करें", managePatientRemindersHomeDescription: "अपने रोगी के रिमाइंडर बनाएं, बदलें और प्रबंधित करें।", signOutCaregiverAccount: "अपने देखभालकर्ता खाते से साइन आउट करें।",
};
const appHomeTelugu = {
  appHomeTitle: "గుర్తుంచుకోండి. చురుకుగా ఉండండి. అనుసంధానంగా ఉండండి.", appHomeDescription: "మీరు చురుకుగా ఉండటానికి, రోజువారీ పనులను గుర్తుంచుకోవడానికి మరియు అనుసంధానంగా ఉండటానికి సహాయపడే సరళమైన జ్ఞాన సహచరుడు.", patientGreeting: "నమస్కారం, {name}!", greetingFallbackName: "అక్కడ", welcomeBackGoodDay: "మళ్లీ స్వాగతం. ఈ రోజును మంచి రోజుగా చేసుకుందాం.", patientCodeLabel: "మీ రోగి కోడ్", patientCodeHelp: "కనెక్ట్ కావడానికి ఈ కోడ్‌ను మీ సంరక్షకుడితో పంచుకోండి.", patientCodeUnavailable: "రోగి కోడ్ అందుబాటులో లేదు", cognitiveActivities: "జ్ఞాన కార్యకలాపాలు", memoryActivityShort: "జ్ఞాపకం", activityShort: "కార్యకలాపం", attentionActivityShort: "శ్రద్ధ", dailyRoutineShort: "రోజువారీ దినచర్య", recallShort: "గుర్తుచేసుకోండి", patternShort: "నమూనా", recognitionShort: "గుర్తింపు", objectShort: "వస్తువు", wellbeingDailySupport: "శ్రేయస్సు మరియు రోజువారీ సహాయం", moodCheckIn: "మానసిక స్థితి తనిఖీ", appElderConnect: "వృద్ధుల అనుసంధానం", appFamily: "కుటుంబ", appFamiliarity: "పరిచయం", caregiverHomeDescription: "రోగి కార్యకలాపాలు, జ్ఞాన పనితీరు, పురోగతి, హెచ్చరికలు మరియు సూచనలను గమనించండి.", openCaregiverDashboard: "సంరక్షకుడి డ్యాష్‌బోర్డ్ తెరవండి", caregiverDashboardDescription: "రోగి వివరాలు, పనితీరు ధోరణులు మరియు రోజువారీ సారాంశాలను చూడండి.", connectPatientHome: "రోగితో అనుసంధానమవండి", connectPatientHomeDescription: "రోగి కోడ్ నమోదు చేసి కనెక్షన్ అభ్యర్థన పంపండి.", managePatientRemindersHome: "రోగి గుర్తుచూపులను నిర్వహించండి", managePatientRemindersHomeDescription: "మీ రోగి గుర్తుచూపులను సృష్టించండి, సవరించండి మరియు నిర్వహించండి.", signOutCaregiverAccount: "మీ సంరక్షకుడి ఖాతా నుండి సైన్ అవుట్ చేయండి.",
};
Object.assign(english, appHomeEnglish);
Object.assign(hindi, appHomeHindi);
Object.assign(telugu, appHomeTelugu);

const dailyCarePlanEnglish = {
  dailyCarePlanHeading: "Daily Care Plan",
  todaysCarePlan: "Today's Care Plan",
  todaysFocus: "Today's focus:",
  todaysMoodCheckComplete: "Today's mood check is complete.",
  completeTodaysMoodCheck: "Complete today's mood check.",
  recommendedFromRecentActivity: "Recommended from your recent activity.",
  markComplete: "Mark complete",
  loadingDailyCarePlan: "Loading today's care plan…",
  unableToLoadDailyCarePlan: "Unable to load today's care plan.",
  unableToCompleteDailyCarePlanItem: "Unable to complete care plan item.",
  memoryActivityName: "Memory Activity",
  attentionActivityName: "Attention Activity",
  dailyRoutineRecallActivityName: "Daily Routine Recall",
  patternRecognitionActivityName: "Pattern Recognition",
  objectRecognitionActivityName: "Object Recognition",
};
const dailyCarePlanHindi = {
  dailyCarePlanHeading: "दैनिक देखभाल योजना",
  todaysCarePlan: "आज की देखभाल योजना",
  todaysFocus: "आज का मुख्य ध्यान:",
  todaysMoodCheckComplete: "आज की मनोदशा जाँच पूरी हो गई है।",
  completeTodaysMoodCheck: "आज की मनोदशा जाँच पूरी करें।",
  recommendedFromRecentActivity: "आपकी हाल की गतिविधि के आधार पर सुझाव।",
  markComplete: "पूरा करें",
  loadingDailyCarePlan: "आज की देखभाल योजना लोड हो रही है…",
  unableToLoadDailyCarePlan: "आज की देखभाल योजना लोड नहीं हो सकी।",
  unableToCompleteDailyCarePlanItem: "देखभाल योजना का कार्य पूरा नहीं हो सका।",
  memoryActivityName: "स्मृति गतिविधि",
  attentionActivityName: "ध्यान गतिविधि",
  dailyRoutineRecallActivityName: "दैनिक दिनचर्या याद",
  patternRecognitionActivityName: "पैटर्न पहचान",
  objectRecognitionActivityName: "वस्तु पहचान",
};
const dailyCarePlanTelugu = {
  dailyCarePlanHeading: "రోజువారీ సంరక్షణ ప్రణాళిక",
  todaysCarePlan: "నేటి సంరక్షణ ప్రణాళిక",
  todaysFocus: "నేటి ప్రధాన దృష్టి:",
  todaysMoodCheckComplete: "నేటి మానసిక స్థితి తనిఖీ పూర్తైంది.",
  completeTodaysMoodCheck: "నేటి మానసిక స్థితి తనిఖీని పూర్తి చేయండి.",
  recommendedFromRecentActivity: "మీ ఇటీవలి కార్యకలాపం ఆధారంగా సూచించబడింది.",
  markComplete: "పూర్తయినట్లు గుర్తించండి",
  loadingDailyCarePlan: "నేటి సంరక్షణ ప్రణాళిక లోడ్ అవుతోంది…",
  unableToLoadDailyCarePlan: "నేటి సంరక్షణ ప్రణాళికను లోడ్ చేయలేకపోయాము.",
  unableToCompleteDailyCarePlanItem: "సంరక్షణ ప్రణాళిక అంశాన్ని పూర్తి చేయలేకపోయాము.",
  memoryActivityName: "జ్ఞాపకశక్తి కార్యకలాపం",
  attentionActivityName: "శ్రద్ధ కార్యకలాపం",
  dailyRoutineRecallActivityName: "రోజువారీ దినచర్య గుర్తింపు",
  patternRecognitionActivityName: "నమూనా గుర్తింపు",
  objectRecognitionActivityName: "వస్తు గుర్తింపు",
};
Object.assign(english, dailyCarePlanEnglish);
Object.assign(hindi, dailyCarePlanHindi);
Object.assign(telugu, dailyCarePlanTelugu);

const elderMessagesEnglish = {
  allowMicrophoneInSettings: "Allow microphone access in Android Settings, then try again.",
  recordingUnavailableInBrowser: "Recording is not available in this browser.",
  unableToStartVoiceRecording: "Unable to start voice recording.",
  unableToSaveVoiceRecording: "Unable to save voice recording. Please record for at least one second.",
  unableToPlayVoiceMessage: "Unable to play this voice message.",
};
const elderMessagesHindi = {
  allowMicrophoneInSettings: "Android सेटिंग्स में माइक्रोफ़ोन की अनुमति दें, फिर दोबारा कोशिश करें।",
  recordingUnavailableInBrowser: "इस ब्राउज़र में रिकॉर्डिंग उपलब्ध नहीं है।",
  unableToStartVoiceRecording: "वॉइस संदेश रिकॉर्ड करना शुरू नहीं हो सका।",
  unableToSaveVoiceRecording: "वॉइस संदेश सहेजा नहीं जा सका। कृपया कम से कम एक सेकंड रिकॉर्ड करें।",
  unableToPlayVoiceMessage: "यह वॉइस संदेश चलाया नहीं जा सका।",
};
const elderMessagesTelugu = {
  allowMicrophoneInSettings: "Android సెట్టింగ్‌లలో మైక్రోఫోన్ అనుమతిని ఇవ్వండి, తర్వాత మళ్లీ ప్రయత్నించండి.",
  recordingUnavailableInBrowser: "ఈ బ్రౌజర్‌లో రికార్డింగ్ అందుబాటులో లేదు.",
  unableToStartVoiceRecording: "వాయిస్ సందేశ రికార్డింగ్‌ను ప్రారంభించలేకపోయాము.",
  unableToSaveVoiceRecording: "వాయిస్ సందేశాన్ని సేవ్ చేయలేకపోయాము. కనీసం ఒక సెకను రికార్డ్ చేయండి.",
  unableToPlayVoiceMessage: "ఈ వాయిస్ సందేశాన్ని ప్లే చేయలేకపోయాము.",
};
Object.assign(english, elderMessagesEnglish);
Object.assign(hindi, elderMessagesHindi);
Object.assign(telugu, elderMessagesTelugu);
english.selectMessageContact = "Select a contact to start messaging.";
hindi.selectMessageContact = "संदेश भेजने के लिए किसी संपर्क को चुनें।";
telugu.selectMessageContact = "సందేశం పంపడానికి ఒక పరిచయాన్ని ఎంచుకోండి.";

const caregiverRequestsEnglish = {
  connectionRequestCount: "Connection requests ({count})",
  failedToLoadConnectionRequests: "Failed to load connection requests.",
  failedToProcessConnectionRequest: "Failed to process connection request.",
};
const caregiverRequestsHindi = {
  connectionRequestCount: "कनेक्शन अनुरोध ({count})",
  failedToLoadConnectionRequests: "कनेक्शन अनुरोध लोड नहीं हो सके।",
  failedToProcessConnectionRequest: "कनेक्शन अनुरोध पूरा नहीं हो सका।",
};
const caregiverRequestsTelugu = {
  connectionRequestCount: "కనెక్షన్ అభ్యర్థనలు ({count})",
  failedToLoadConnectionRequests: "కనెక్షన్ అభ్యర్థనలను లోడ్ చేయలేకపోయాము.",
  failedToProcessConnectionRequest: "కనెక్షన్ అభ్యర్థనను పూర్తి చేయలేకపోయాము.",
};
Object.assign(english, caregiverRequestsEnglish);
Object.assign(hindi, caregiverRequestsHindi);
Object.assign(telugu, caregiverRequestsTelugu);

const memoryGameEnglish = {
  memoryGameEyebrow: "Memory Activity", memoryGameTitle: "Find the matching pairs",
  memoryGameDescription: "Take your time. Turn over two cards and try to remember where each picture is.",
  moves: "Moves", memoryGameProgress: "Game progress", pairsFound: "Pairs found", pairsProgress: "{found} of {total}", turnsTaken: "Turns taken", activityLevel: "Activity level",
  memoryGameTip: "Choose one card, then choose another card to look for its match.", matchedCard: "Matched card", selectedCard: "Selected card", faceDownCard: "Face-down card",
  wonderful: "Wonderful!", savingProgress: "Saving your progress…", playAgain: "Play again",
  foundAllPairsInMoves: "You found all the pairs in {moves} moves.", gameSavedOffline: "Game saved offline. It will sync when internet returns.",
  progressSaved: "Your progress has been saved.", gameCompletedProgressNotSaved: "Game completed, but progress could not be saved.",
};
const memoryGameHindi = {
  memoryGameEyebrow: "स्मृति गतिविधि", memoryGameTitle: "मिलते-जुलते जोड़े खोजें",
  memoryGameDescription: "आराम से खेलें। दो कार्ड पलटें और याद रखने की कोशिश करें कि हर चित्र कहाँ है।",
  moves: "चालें", memoryGameProgress: "खेल की प्रगति", pairsFound: "मिले हुए जोड़े", pairsProgress: "कुल {total} में से {found}", turnsTaken: "ली गई चालें", activityLevel: "गतिविधि स्तर",
  memoryGameTip: "एक कार्ड चुनें, फिर उसका जोड़ा ढूँढ़ने के लिए दूसरा कार्ड चुनें।", matchedCard: "मिलान किया हुआ कार्ड", selectedCard: "चुना गया कार्ड", faceDownCard: "बंद कार्ड",
  wonderful: "बहुत बढ़िया!", savingProgress: "आपकी प्रगति सहेजी जा रही है…", playAgain: "फिर से खेलें",
  foundAllPairsInMoves: "आपने सभी जोड़े {moves} चालों में ढूँढ़ लिए।", gameSavedOffline: "खेल ऑफ़लाइन सहेज लिया गया है। इंटरनेट आने पर यह सिंक हो जाएगा।",
  progressSaved: "आपकी प्रगति सहेज ली गई है।", gameCompletedProgressNotSaved: "खेल पूरा हुआ, लेकिन प्रगति सहेजी नहीं जा सकी।",
};
const memoryGameTelugu = {
  memoryGameEyebrow: "జ్ఞాపకశక్తి కార్యకలాపం", memoryGameTitle: "సరిపోయే జతలను కనుగొనండి",
  memoryGameDescription: "నెమ్మదిగా ఆడండి. రెండు కార్డులను తిప్పి, ప్రతి చిత్రం ఎక్కడ ఉందో గుర్తుంచుకోవడానికి ప్రయత్నించండి.",
  moves: "చలనాలు", memoryGameProgress: "ఆట పురోగతి", pairsFound: "కనుగొన్న జతలు", pairsProgress: "మొత్తం {total}లో {found}", turnsTaken: "తీసుకున్న చలనాలు", activityLevel: "కార్యకలాప స్థాయి",
  memoryGameTip: "ఒక కార్డును ఎంచుకుని, దాని జతను కనుగొనడానికి మరో కార్డును ఎంచుకోండి.", matchedCard: "సరిపోయిన కార్డు", selectedCard: "ఎంచుకున్న కార్డు", faceDownCard: "మూసి ఉన్న కార్డు",
  wonderful: "చాలా బాగా చేశారు!", savingProgress: "మీ పురోగతి సేవ్ అవుతోంది…", playAgain: "మళ్లీ ఆడండి",
  foundAllPairsInMoves: "మీరు అన్ని జతలను {moves} చలనాల్లో కనుగొన్నారు.", gameSavedOffline: "ఆట ఆఫ్‌లైన్‌లో సేవ్ అయింది. ఇంటర్నెట్ వచ్చినప్పుడు సమకాలీకరించబడుతుంది.",
  progressSaved: "మీ పురోగతి సేవ్ అయింది.", gameCompletedProgressNotSaved: "ఆట పూర్తైంది, కానీ పురోగతిని సేవ్ చేయలేకపోయాము.",
};
Object.assign(english, memoryGameEnglish);
Object.assign(hindi, memoryGameHindi);
Object.assign(telugu, memoryGameTelugu);

const attentionGameEnglish = {
  attentionGameEyebrow: "Attention Activity", attentionGameTitle: "Focus on the target",
  attentionGameDescription: "Look at the target symbol and select it as quickly and accurately as you can.",
  round: "Round", timeRemaining: "Time remaining", attentionGameTip: "Find the same symbol shown in the target box below.",
  targetLabel: "Target", secondsRemaining: "seconds remaining", chooseSymbol: "Choose this symbol", attentionGameProgress: "Game progress",
  attentionGameSummary: "Round {round} • Level {level} • Time: {time}s", attentionRoundProgress: "{current} of {total}",
  correctAnswers: "Correct answers", wellDone: "Well done!", attentionCompletedAt: "Completed at level {level}",
  answeredCorrectly: "You answered {correct} out of {total} correctly.", activityCompletedProgressNotSaved: "Activity completed, but progress could not be saved.",
};
const attentionGameHindi = {
  attentionGameEyebrow: "ध्यान गतिविधि", attentionGameTitle: "लक्ष्य पर ध्यान दें",
  attentionGameDescription: "लक्ष्य चिन्ह को देखें और उसे जितना जल्दी व सही हो सके चुनें।",
  round: "दौर", timeRemaining: "शेष समय", attentionGameTip: "नीचे लक्ष्य बॉक्स में दिखा वही चिन्ह खोजें।",
  targetLabel: "लक्ष्य", secondsRemaining: "सेकंड शेष", chooseSymbol: "यह चिन्ह चुनें", attentionGameProgress: "खेल की प्रगति",
  attentionGameSummary: "दौर {round} • स्तर {level} • समय: {time} सेकंड", attentionRoundProgress: "कुल {total} में से {current}",
  correctAnswers: "सही उत्तर", wellDone: "बहुत अच्छा!", attentionCompletedAt: "स्तर {level} पर पूरा हुआ",
  answeredCorrectly: "आपने {total} में से {correct} सही उत्तर दिए।", activityCompletedProgressNotSaved: "गतिविधि पूरी हुई, लेकिन प्रगति सहेजी नहीं जा सकी।",
};
const attentionGameTelugu = {
  attentionGameEyebrow: "శ్రద్ధ కార్యకలాపం", attentionGameTitle: "లక్ష్యంపై దృష్టి పెట్టండి",
  attentionGameDescription: "లక్ష్య చిహ్నాన్ని చూసి, వీలైనంత త్వరగా మరియు సరిగ్గా ఎంచుకోండి.",
  round: "రౌండ్", timeRemaining: "మిగిలిన సమయం", attentionGameTip: "క్రింది లక్ష్య పెట్టెలో చూపిన అదే చిహ్నాన్ని కనుగొనండి.",
  targetLabel: "లక్ష్యం", secondsRemaining: "సెకన్లు మిగిలి ఉన్నాయి", chooseSymbol: "ఈ చిహ్నాన్ని ఎంచుకోండి", attentionGameProgress: "ఆట పురోగతి",
  attentionGameSummary: "రౌండ్ {round} • స్థాయి {level} • సమయం: {time} సె.", attentionRoundProgress: "మొత్తం {total}లో {current}",
  correctAnswers: "సరైన సమాధానాలు", wellDone: "బాగా చేశారు!", attentionCompletedAt: "స్థాయి {level} వద్ద పూర్తయింది",
  answeredCorrectly: "మీరు {total}లో {correct} సరైన సమాధానాలు ఇచ్చారు.", activityCompletedProgressNotSaved: "కార్యకలాపం పూర్తైంది, కానీ పురోగతిని సేవ్ చేయలేకపోయాము.",
};
Object.assign(english, attentionGameEnglish);
Object.assign(hindi, attentionGameHindi);
Object.assign(telugu, attentionGameTelugu);

const patternGameEnglish = {
  patternGameEyebrow: "Pattern Recognition", preparingActivity: "Preparing your activity…", patternGameTitle: "Find the missing pattern",
  patternGameDescription: "Look carefully at the sequence and choose what comes next.", question: "Question", patternGameTip: "Look for what repeats, then choose the symbol that completes the pattern.",
  whatComesNext: "What comes next?", patternActivityCompletion: "You completed the pattern recognition activity.", activityComplete: "Activity complete", difficulty: "Difficulty", backToHome: "Back to Home",
  patternQuestionProgress: "Question {current} of {total}", activityProgress: "Activity progress", answerOption: "Answer: {option}",
};
const patternGameHindi = {
  patternGameEyebrow: "पैटर्न पहचान", preparingActivity: "आपकी गतिविधि तैयार की जा रही है…", patternGameTitle: "गायब पैटर्न खोजें",
  patternGameDescription: "क्रम को ध्यान से देखें और अगला चिन्ह चुनें।", question: "प्रश्न", patternGameTip: "जो दोहराया जा रहा है उसे देखें, फिर पैटर्न पूरा करने वाला चिन्ह चुनें।",
  whatComesNext: "इसके बाद क्या आएगा?", patternActivityCompletion: "आपने पैटर्न पहचान गतिविधि पूरी कर ली है।", activityComplete: "गतिविधि पूरी हुई", difficulty: "कठिनाई", backToHome: "होम पर वापस जाएँ",
  patternQuestionProgress: "प्रश्न {current} / {total}", activityProgress: "गतिविधि प्रगति", answerOption: "उत्तर: {option}",
};
const patternGameTelugu = {
  patternGameEyebrow: "నమూనా గుర్తింపు", preparingActivity: "మీ కార్యకలాపం సిద్ధమవుతోంది…", patternGameTitle: "తప్పిపోయిన నమూనాను కనుగొనండి",
  patternGameDescription: "క్రమాన్ని జాగ్రత్తగా చూసి, తరువాత ఏమి వస్తుందో ఎంచుకోండి.", question: "ప్రశ్న", patternGameTip: "ఏది పునరావృతమవుతుందో చూసి, నమూనాను పూర్తి చేసే చిహ్నాన్ని ఎంచుకోండి.",
  whatComesNext: "తర్వాత ఏమి వస్తుంది?", patternActivityCompletion: "మీరు నమూనా గుర్తింపు కార్యకలాపాన్ని పూర్తి చేశారు.", activityComplete: "కార్యకలాపం పూర్తయింది", difficulty: "కష్టతర స్థాయి", backToHome: "హోమ్‌కు తిరిగి వెళ్లండి",
  patternQuestionProgress: "ప్రశ్న {current} / {total}", activityProgress: "కార్యకలాప పురోగతి", answerOption: "సమాధానం: {option}",
};
Object.assign(english, patternGameEnglish);
Object.assign(hindi, patternGameHindi);
Object.assign(telugu, patternGameTelugu);

const objectRecognitionEnglish = {
  objectRecognitionTitle: "Recognize the object",
  objectRecognitionDescription: "Look at the object and choose the correct name.",
  objectRecognitionTip: "Look carefully, then select the name that matches the object.",
  whatIsThis: "What is this?",
  objectRecognitionCompletion: "You completed the object recognition activity.",
  objectRecognitionQuestionProgress: "Question {current} of {total}",
  objectRecognitionDifficultyLevel: "Level {level}",
};
const objectRecognitionHindi = {
  objectRecognitionTitle: "वस्तु को पहचानें",
  objectRecognitionDescription: "वस्तु को देखें और सही नाम चुनें।",
  objectRecognitionTip: "ध्यान से देखें, फिर वस्तु के सही नाम को चुनें।",
  whatIsThis: "यह क्या है?",
  objectRecognitionCompletion: "आपने वस्तु पहचान गतिविधि पूरी कर ली है।",
  objectRecognitionQuestionProgress: "प्रश्न {current} / {total}",
  objectRecognitionDifficultyLevel: "स्तर {level}",
};
const objectRecognitionTelugu = {
  objectRecognitionTitle: "వస్తువును గుర్తించండి",
  objectRecognitionDescription: "వస్తువును చూసి సరైన పేరును ఎంచుకోండి.",
  objectRecognitionTip: "జాగ్రత్తగా చూసి, వస్తువుకు సరిపోయే పేరును ఎంచుకోండి.",
  whatIsThis: "ఇది ఏమిటి?",
  objectRecognitionCompletion: "మీరు వస్తువు గుర్తింపు కార్యకలాపాన్ని పూర్తి చేశారు.",
  objectRecognitionQuestionProgress: "ప్రశ్న {current} / {total}",
  objectRecognitionDifficultyLevel: "స్థాయి {level}",
};
Object.assign(english, objectRecognitionEnglish);
Object.assign(hindi, objectRecognitionHindi);
Object.assign(telugu, objectRecognitionTelugu);

const dailyRoutineRecallEnglish = {
  dailyRoutineRecallTitle: "Remember your routine",
  routineSkip: "Skip",
  routineListenInstructions: "Listen to the question. Look at the pictures, then tap your answer. You can tap the speaker on any picture to hear what it shows. When you are ready, tap Next.",
  routinePlayInstructions: "Play Instructions",
  routineReplayQuestion: "Replay question",
  routineReplayFeedback: "Replay feedback",
  routineListenChoice: "Listen to picture description: {choice}",
  routineSpeechUnavailable: "Audio could not play. Try the speaker again or read the question below.",
  routineVoiceCorrect: "Well done! Tap Next.",
  routineVoiceRetry: "That’s okay. Let’s try another picture.",
  routineVoiceSkipped: "Question skipped. Tap Next when you’re ready.",
  routineVoiceComplete: "Well done! You finished Daily Routine Recall. You can play again or go back home.",
  routineStep: "Question {step}",
  routineStepComplete: "Question {step} complete",
  routinePlayAgain: "Play Again",
  routineSavedOffline: "Your activity will sync when you’re back online.",
  dailyRoutineRecallDescription: "Think about your usual daily activities and choose the best answer.",
  dailyRoutineRecallTip: "Read each choice carefully, then select the answer that feels right.",
  dailyRoutineRecallCompletion: "You completed today's routine recall activity.",
  dailyRoutineRecallQuestionProgress: "{current} of {total}",
  dailyRoutineRecallDifficultyLevel: "Level {level}",
};
const dailyRoutineRecallHindi = {
  dailyRoutineRecallTitle: "अपनी दिनचर्या याद करें",
  routineSkip: "छोड़ें",
  routineListenInstructions: "सवाल सुनें। तस्वीरें देखें और अपना जवाब चुनें। किसी तस्वीर का विवरण सुनने के लिए उसका स्पीकर दबाएँ। तैयार होने पर आगे दबाएँ।",
  routinePlayInstructions: "निर्देश सुनें",
  routineReplayQuestion: "सवाल फिर सुनें",
  routineReplayFeedback: "प्रतिक्रिया फिर सुनें",
  routineListenChoice: "तस्वीर का विवरण सुनें: {choice}",
  routineSpeechUnavailable: "ऑडियो नहीं चला। स्पीकर फिर दबाएँ या नीचे सवाल पढ़ें।",
  routineVoiceCorrect: "बहुत अच्छा! आगे दबाएँ।",
  routineVoiceRetry: "कोई बात नहीं। कोई और तस्वीर चुनकर देखें।",
  routineVoiceSkipped: "सवाल छोड़ दिया गया। तैयार होने पर आगे दबाएँ।",
  routineVoiceComplete: "बहुत अच्छा! आपने गतिविधि पूरी की। आप फिर खेल सकते हैं या होम पर लौट सकते हैं।",
  routineStep: "सवाल {step}",
  routineStepComplete: "सवाल {step} पूरा",
  routinePlayAgain: "फिर खेलें",
  routineSavedOffline: "इंटरनेट जुड़ने पर गतिविधि सिंक होगी।",
  dailyRoutineRecallDescription: "अपनी रोज़ की गतिविधियों के बारे में सोचें और सबसे अच्छा उत्तर चुनें।",
  dailyRoutineRecallTip: "हर विकल्प को ध्यान से पढ़ें और सही उत्तर चुनें।",
  dailyRoutineRecallCompletion: "आपने आज की दिनचर्या याद करने की गतिविधि पूरी कर ली है।",
  dailyRoutineRecallQuestionProgress: "{current} / {total}",
  dailyRoutineRecallDifficultyLevel: "स्तर {level}",
};
const dailyRoutineRecallTelugu = {
  dailyRoutineRecallTitle: "మీ దినచర్యను గుర్తు చేసుకోండి",
  routineSkip: "దాటవేయండి",
  routineListenInstructions: "ప్రశ్న వినండి. చిత్రాలను చూసి మీ జవాబును తాకండి. చిత్రం గురించి వినడానికి దాని స్పీకర్‌ను తాకండి. సిద్ధంగా ఉన్నప్పుడు తదుపరిని తాకండి.",
  routinePlayInstructions: "సూచనలు వినండి",
  routineReplayQuestion: "ప్రశ్నను మళ్లీ వినండి",
  routineReplayFeedback: "స్పందనను మళ్లీ వినండి",
  routineListenChoice: "చిత్రం గురించి వినండి: {choice}",
  routineSpeechUnavailable: "ఆడియో ప్లే కాలేదు. స్పీకర్‌ను మళ్లీ తాకండి లేదా కింది ప్రశ్నను చదవండి.",
  routineVoiceCorrect: "బాగా చేశారు! తదుపరిని తాకండి.",
  routineVoiceRetry: "పర్వాలేదు. మరొక చిత్రాన్ని ప్రయత్నించండి.",
  routineVoiceSkipped: "ప్రశ్న దాటవేశారు. సిద్ధంగా ఉన్నప్పుడు తదుపరిని తాకండి.",
  routineVoiceComplete: "బాగా చేశారు! మీరు ఈ కార్యకలాపాన్ని పూర్తి చేశారు. మళ్లీ ఆడవచ్చు లేదా హోమ్‌కు వెళ్లవచ్చు.",
  routineStep: "ప్రశ్న {step}",
  routineStepComplete: "ప్రశ్న {step} పూర్తయింది",
  routinePlayAgain: "మళ్లీ ఆడండి",
  routineSavedOffline: "ఇంటర్నెట్ కనెక్ట్ అయినప్పుడు మీ కార్యకలాపం సింక్ అవుతుంది.",
  dailyRoutineRecallDescription: "మీ సాధారణ రోజువారీ పనుల గురించి ఆలోచించి సరైన సమాధానాన్ని ఎంచుకోండి.",
  dailyRoutineRecallTip: "ప్రతి ఎంపికను జాగ్రత్తగా చదివి సరైన సమాధానాన్ని ఎంచుకోండి.",
  dailyRoutineRecallCompletion: "మీరు ఈరోజు దినచర్య గుర్తింపు కార్యకలాపాన్ని పూర్తి చేశారు.",
  dailyRoutineRecallQuestionProgress: "{current} / {total}",
  dailyRoutineRecallDifficultyLevel: "స్థాయి {level}",
};
Object.assign(english, dailyRoutineRecallEnglish);
Object.assign(hindi, dailyRoutineRecallHindi);
Object.assign(telugu, dailyRoutineRecallTelugu);

const moodCheckInEnglish = {
  moodCheckInEyebrow: "Emotional Well-being",
  moodCheckInTitle: "How are you feeling today?",
  moodCheckInSubtitle: "Choose the feeling that best describes how you feel right now.",
  moodNoWrongAnswer: "Tap the face that best shows how you feel right now.",
  moodHistoryTitle: "Your Mood History",
  moodHistorySubtitle: "Your latest check-in for each of the past seven days.",
  moodNoCheckIn: "No check-in",
  moodYouChose: "You chose {mood}",
  moodFeelingSaved: "Feeling saved",
  saveMyFeeling: "Save Check-in",
  moodPrivacy: "Your feelings are private and help you notice your well-being over time.",
  unableToSaveFeeling: "Unable to save your feeling. Please try again.",
  moodHappy: "Happy", moodHappyMessage: "That's wonderful! Keep enjoying your day.",
  moodOkay: "Okay", moodOkayMessage: "That's good. Take your time and enjoy your day.",
  sessionExpired: "Your session has expired. Please sign in again.",
  moodNeutral: "Neutral", moodNotSure: "Not sure", moodNotSureMessage: "That's okay. Take a gentle moment for yourself.",
  moodWorried: "Worried", moodWorriedMessage: "It's okay to feel worried. Take a slow breath and relax.",
  moodSad: "Sad", moodSadMessage: "I'm sorry you're feeling sad. You are not alone.",
};
const moodCheckInHindi = {
  moodCheckInEyebrow: "भावनात्मक स्वास्थ्य",
  moodCheckInTitle: "आज आप कैसा महसूस कर रहे हैं?",
  moodCheckInSubtitle: "उस भावना को चुनें जो इस समय आपकी भावना को सबसे अच्छी तरह बताती है।",
  moodHistoryTitle: "आपका मूड इतिहास",
  moodHistorySubtitle: "पिछले सात दिनों में हर दिन की आखिरी प्रविष्टि।",
  moodNoCheckIn: "कोई प्रविष्टि नहीं",
  moodNoWrongAnswer: "कोई उत्तर सही या गलत नहीं है।",
  moodYouChose: "आपने चुना: {mood}",
  moodFeelingSaved: "भावना सहेज ली गई",
  saveMyFeeling: "अपनी भावना सहेजें",
  moodPrivacy: "आपकी भावनाएँ निजी हैं और समय के साथ आपकी सेहत को समझने में मदद करती हैं।",
  unableToSaveFeeling: "आपकी भावना सहेजी नहीं जा सकी। कृपया फिर कोशिश करें।",
  moodHappy: "खुश", moodHappyMessage: "यह बहुत अच्छा है! अपने दिन का आनंद लेते रहें।",
  moodOkay: "ठीक", moodOkayMessage: "यह अच्छा है। आराम से अपना दिन बिताएँ।",
  sessionExpired: "आपका सत्र समाप्त हो गया है। कृपया फिर से साइन इन करें।",
  moodNeutral: "तटस्थ", moodNotSure: "पता नहीं", moodNotSureMessage: "कोई बात नहीं। अपने लिए एक शांत पल लें।",
  moodWorried: "चिंतित", moodWorriedMessage: "चिंतित महसूस करना ठीक है। धीरे से साँस लें और आराम करें।",
  moodSad: "उदास", moodSadMessage: "मुझे दुख है कि आप उदास हैं। आप अकेले नहीं हैं।",
};
const moodCheckInTelugu = {
  moodCheckInEyebrow: "భావోద్వేగ శ్రేయస్సు",
  moodCheckInTitle: "ఈ రోజు మీరు ఎలా భావిస్తున్నారు?",
  moodCheckInSubtitle: "ఇప్పుడు మీరు ఎలా భావిస్తున్నారో ఉత్తమంగా తెలిపే భావనను ఎంచుకోండి.",
  moodHistoryTitle: "మీ మూడ్ చరిత్ర",
  moodHistorySubtitle: "గత ఏడు రోజులలో ప్రతి రోజు చివరి నమోదు.",
  moodNoCheckIn: "నమోదు లేదు",
  moodNoWrongAnswer: "సరైన లేదా తప్పు సమాధానం లేదు.",
  moodYouChose: "మీరు ఎంచుకున్నది: {mood}",
  moodFeelingSaved: "భావన సేవ్ చేయబడింది",
  saveMyFeeling: "నా భావనను సేవ్ చేయండి",
  moodPrivacy: "మీ భావనలు వ్యక్తిగతమైనవి మరియు కాలక్రమేణా మీ శ్రేయస్సును గమనించడంలో సహాయపడతాయి.",
  unableToSaveFeeling: "మీ భావనను సేవ్ చేయలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.",
  moodHappy: "సంతోషంగా", moodHappyMessage: "అది చాలా బాగుంది! మీ రోజును ఆనందంగా గడపండి.",
  moodOkay: "బాగున్నాను", moodOkayMessage: "అది మంచిది. నెమ్మదిగా మీ రోజును ఆనందించండి.",
  sessionExpired: "మీ సెషన్ ముగిసింది. దయచేసి మళ్లీ సైన్ ఇన్ చేయండి.",
  moodNeutral: "తటస్థం", moodNotSure: "తెలియదు", moodNotSureMessage: "పర్వాలేదు. మీ కోసం ఒక ప్రశాంతమైన క్షణం తీసుకోండి.",
  moodWorried: "ఆందోళనగా", moodWorriedMessage: "ఆందోళన చెందడం సహజం. నెమ్మదిగా శ్వాస తీసుకుని విశ్రాంతి తీసుకోండి.",
  moodSad: "విచారంగా", moodSadMessage: "మీరు విచారంగా ఉన్నందుకు బాధగా ఉంది. మీరు ఒంటరిగా లేరు.",
};
Object.assign(english, moodCheckInEnglish);
Object.assign(hindi, moodCheckInHindi);
Object.assign(telugu, moodCheckInTelugu);

const familyFamiliarityTrainingEnglish = {
  familyFamiliarityTitle: "Let's remember together",
  preparingFamiliarPhoto: "Preparing a familiar photo…",
  familiarPhotoCouldNotLoad: "The familiar person's photo could not be loaded.",
  couldNotPrepareFamiliaritySession: "Could not prepare the familiarity session.",
  couldNotSaveFamiliaritySession: "Could not save the familiarity session.",
  familiaritySessionComplete: "Familiarity session complete",
  reviewedFamiliarPeople: "You reviewed {count} familiar people.",
  familiarPersonProgress: "Person {current} of {total}",
  thisIs: "This is",
  hearNameAgain: "Hear the name again",
  nextPerson: "Next person",
  finishFamiliarity: "Finish",
};
const familyFamiliarityTrainingHindi = {
  familyFamiliarityTitle: "आइए साथ में याद करें",
  preparingFamiliarPhoto: "परिचित फोटो तैयार की जा रही है…",
  familiarPhotoCouldNotLoad: "परिचित व्यक्ति की फोटो लोड नहीं हो सकी।",
  couldNotPrepareFamiliaritySession: "परिचय सत्र तैयार नहीं हो सका।",
  couldNotSaveFamiliaritySession: "परिचय सत्र सहेजा नहीं जा सका।",
  familiaritySessionComplete: "परिचित लोगों का सत्र पूरा हुआ",
  reviewedFamiliarPeople: "आपने {count} परिचित लोगों को देखा।",
  familiarPersonProgress: "व्यक्ति {current} / {total}",
  thisIs: "ये हैं",
  hearNameAgain: "नाम फिर से सुनें",
  nextPerson: "अगला व्यक्ति",
  finishFamiliarity: "पूरा करें",
};
const familyFamiliarityTrainingTelugu = {
  familyFamiliarityTitle: "కలిసి గుర్తు చేసుకుందాం",
  preparingFamiliarPhoto: "తెలిసిన వ్యక్తి ఫోటో సిద్ధం అవుతోంది…",
  familiarPhotoCouldNotLoad: "తెలిసిన వ్యక్తి ఫోటోను లోడ్ చేయలేకపోయాము.",
  couldNotPrepareFamiliaritySession: "పరిచయ సత్రాన్ని సిద్ధం చేయలేకపోయాము.",
  couldNotSaveFamiliaritySession: "పరిచయ సత్రాన్ని సేవ్ చేయలేకపోయాము.",
  familiaritySessionComplete: "పరిచయ సత్రం పూర్తయింది",
  reviewedFamiliarPeople: "మీరు {count} తెలిసిన వ్యక్తులను చూశారు.",
  familiarPersonProgress: "వ్యక్తి {current} / {total}",
  thisIs: "వీరు",
  hearNameAgain: "పేరును మళ్లీ వినండి",
  nextPerson: "తర్వాతి వ్యక్తి",
  finishFamiliarity: "ముగించు",
};
Object.assign(english, familyFamiliarityTrainingEnglish);
Object.assign(hindi, familyFamiliarityTrainingHindi);
Object.assign(telugu, familyFamiliarityTrainingTelugu);

const loginEnglish = {
  welcomeTo: "Welcome to", cognitiveCompanionDescription: "Your cognitive companion designed to help you stay engaged, active & connected every day.", securePrivate: "Secure & Private", caregiverConnected: "Caregiver Connected", designedForYou: "Designed for You", createYourAccount: "Create your account", welcomeBack: "Welcome back!", joinWellnessJourney: "Join MindCare and begin your wellness journey.", signInContinue: "Sign in to continue to your MindCare account.", fullName: "Full name", enterFullName: "Enter your full name", emailAddress: "Email address", enterEmailAddress: "Enter your email address", password: "Password", enterPassword: "Enter your password", showOrHidePassword: "Show or hide password", accountType: "Account type", forgotPassword: "Forgot Password?", creatingAccount: "Creating account…", signingIn: "Signing in…", createAccount: "Create Account", signIn: "Sign In", or: "or", alreadyHaveAccountSignIn: "Already have an account? Sign In", createNewAccount: "Create New Account", yourDataSafe: "Your data is safe with us.", securityDescription: "We use advanced security to protect your information.", simple: "Simple", friendly: "Friendly", pleaseEnterEmailPassword: "Please enter your email and password.", loginFailed: "Login failed.", fillRequiredFields: "Please fill in all required fields.", passwordMinimumLength: "Password must be at least 6 characters.", enterPatientAgeGender: "Please enter the patient's age and gender.", failedCreatePatientProfile: "Failed to create patient profile.", registrationFailed: "Registration failed.", accountCreatedSuccessfully: "Account created successfully.",
};
const loginHindi = {
  welcomeTo: "आपका स्वागत है", cognitiveCompanionDescription: "आपका संज्ञानात्मक साथी, जो आपको हर दिन सक्रिय, जुड़े और व्यस्त रहने में सहायता करता है।", securePrivate: "सुरक्षित और निजी", caregiverConnected: "देखभालकर्ता से जुड़ा", designedForYou: "आपके लिए बनाया गया", createYourAccount: "अपना खाता बनाएँ", welcomeBack: "फिर से स्वागत है!", joinWellnessJourney: "MindCare से जुड़ें और अपनी स्वस्थता यात्रा शुरू करें।", signInContinue: "अपने MindCare खाते में जारी रखने के लिए साइन इन करें।", fullName: "पूरा नाम", enterFullName: "अपना पूरा नाम लिखें", emailAddress: "ईमेल पता", enterEmailAddress: "अपना ईमेल पता लिखें", password: "पासवर्ड", enterPassword: "अपना पासवर्ड लिखें", showOrHidePassword: "पासवर्ड दिखाएँ या छिपाएँ", accountType: "खाते का प्रकार", forgotPassword: "पासवर्ड भूल गए?", creatingAccount: "खाता बनाया जा रहा है…", signingIn: "साइन इन हो रहा है…", createAccount: "खाता बनाएँ", signIn: "साइन इन करें", or: "या", alreadyHaveAccountSignIn: "क्या पहले से खाता है? साइन इन करें", createNewAccount: "नया खाता बनाएँ", yourDataSafe: "आपकी जानकारी हमारे पास सुरक्षित है।", securityDescription: "हम आपकी जानकारी की सुरक्षा के लिए उन्नत सुरक्षा का उपयोग करते हैं।", simple: "सरल", friendly: "अनुकूल", pleaseEnterEmailPassword: "कृपया अपना ईमेल और पासवर्ड लिखें।", loginFailed: "साइन इन नहीं हो सका।", fillRequiredFields: "कृपया सभी आवश्यक जानकारी भरें।", passwordMinimumLength: "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।", enterPatientAgeGender: "कृपया रोगी की आयु और लिंग लिखें।", failedCreatePatientProfile: "रोगी प्रोफ़ाइल नहीं बन सकी।", registrationFailed: "पंजीकरण नहीं हो सका।", accountCreatedSuccessfully: "खाता सफलतापूर्वक बन गया।",
};
const loginTelugu = {
  welcomeTo: "స్వాగతం", cognitiveCompanionDescription: "ప్రతి రోజు మీరు చురుకుగా, ఆసక్తిగా మరియు అనుసంధానంగా ఉండటానికి సహాయపడే మీ జ్ఞాన సహచరుడు.", securePrivate: "సురక్షితం మరియు వ్యక్తిగతం", caregiverConnected: "సంరక్షకుడితో అనుసంధానం", designedForYou: "మీ కోసం రూపొందించబడింది", createYourAccount: "మీ ఖాతాను సృష్టించండి", welcomeBack: "మళ్లీ స్వాగతం!", joinWellnessJourney: "MindCareలో చేరి మీ శ్రేయస్సు ప్రయాణాన్ని ప్రారంభించండి.", signInContinue: "మీ MindCare ఖాతాలో కొనసాగడానికి సైన్ ఇన్ చేయండి.", fullName: "పూర్తి పేరు", enterFullName: "మీ పూర్తి పేరును నమోదు చేయండి", emailAddress: "ఇమెయిల్ చిరునామా", enterEmailAddress: "మీ ఇమెయిల్ చిరునామాను నమోదు చేయండి", password: "పాస్‌వర్డ్", enterPassword: "మీ పాస్‌వర్డ్‌ను నమోదు చేయండి", showOrHidePassword: "పాస్‌వర్డ్‌ను చూపండి లేదా దాచండి", accountType: "ఖాతా రకం", forgotPassword: "పాస్‌వర్డ్ మర్చిపోయారా?", creatingAccount: "ఖాతా సృష్టిస్తోంది…", signingIn: "సైన్ ఇన్ అవుతోంది…", createAccount: "ఖాతాను సృష్టించండి", signIn: "సైన్ ఇన్ చేయండి", or: "లేదా", alreadyHaveAccountSignIn: "ఇప్పటికే ఖాతా ఉందా? సైన్ ఇన్ చేయండి", createNewAccount: "కొత్త ఖాతాను సృష్టించండి", yourDataSafe: "మీ సమాచారం మా వద్ద సురక్షితంగా ఉంది.", securityDescription: "మీ సమాచారాన్ని కాపాడటానికి మేము అధునాతన భద్రతను ఉపయోగిస్తాము.", simple: "సులభం", friendly: "స్నేహపూర్వకం", pleaseEnterEmailPassword: "దయచేసి మీ ఇమెయిల్ మరియు పాస్‌వర్డ్‌ను నమోదు చేయండి.", loginFailed: "సైన్ ఇన్ విఫలమైంది.", fillRequiredFields: "దయచేసి అవసరమైన అన్ని వివరాలు నమోదు చేయండి.", passwordMinimumLength: "పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.", enterPatientAgeGender: "దయచేసి రోగి వయస్సు మరియు లింగాన్ని నమోదు చేయండి.", failedCreatePatientProfile: "రోగి ప్రొఫైల్‌ను సృష్టించలేకపోయాము.", registrationFailed: "నమోదు విఫలమైంది.", accountCreatedSuccessfully: "ఖాతా విజయవంతంగా సృష్టించబడింది.",
};
Object.assign(english, loginEnglish);
Object.assign(hindi, loginHindi);
Object.assign(telugu, loginTelugu);

Object.assign(english, {
  careHeroTitle: "Cognitive care for a more familiar tomorrow",
  accountAccess: "Account access",
  workspacePlay: "Play",
  averageScore: "Average score",
  averageAccuracy: "Average accuracy",
  playActivity: "Play {activity}",
  copyPatientCode: "Copy",
  patientCodeCopied: "Patient code copied.",
  patientCodeCopyFailed: "Could not copy the code. Select it to copy manually.",
});
Object.assign(hindi, {
  careHeroTitle: "एक अधिक परिचित कल के लिए संज्ञानात्मक देखभाल",
  accountAccess: "खाते में प्रवेश",
  workspacePlay: "खेलें",
  averageScore: "औसत स्कोर",
  averageAccuracy: "औसत सटीकता",
  playActivity: "{activity} खेलें",
  copyPatientCode: "कॉपी करें",
  patientCodeCopied: "रोगी कोड कॉपी हो गया।",
  patientCodeCopyFailed: "कोड कॉपी नहीं हुआ। कोड चुनकर उसे कॉपी करें।",
});
Object.assign(english, {
  caregiverProfileAccount: "Caregiver account",
  caregiverProfilePhone: "Phone number (optional)",
});
Object.assign(hindi, {
  caregiverProfileAccount: "देखभालकर्ता का खाता",
  caregiverProfilePhone: "फ़ोन नंबर (वैकल्पिक)",
});
Object.assign(telugu, {
  caregiverProfileAccount: "సంరక్షకుడి ఖాతా",
  caregiverProfilePhone: "ఫోన్ నంబర్ (ఐచ్ఛికం)",
});
Object.assign(telugu, {
  careHeroTitle: "మరింత సుపరిచితమైన రేపటి కోసం జ్ఞాన సంరక్షణ",
  accountAccess: "ఖాతా ప్రవేశం",
  workspacePlay: "ఆడండి",
  averageScore: "సగటు స్కోరు",
  averageAccuracy: "సగటు ఖచ్చితత్వం",
  playActivity: "{activity} ఆడండి",
  copyPatientCode: "కాపీ చేయండి",
  patientCodeCopied: "రోగి కోడ్ కాపీ అయింది.",
  patientCodeCopyFailed: "కోడ్ కాపీ కాలేదు. కోడ్‌ను ఎంచుకుని కాపీ చేయండి.",
});

const notificationEnglish = {
  reminderNotificationTitle: "Reminder: {title}",
  reminderNotificationBody: "It is time for your scheduled activity.",
  emergencyNotificationChannelName: "Wandering and emergency alerts",
  emergencyNotificationChannelDescription: "Urgent notifications when a patient leaves the configured safe zone.",
  emergencyNotificationTitle: "Emergency: patient outside safe zone",
  emergencyNotificationBody: "{patientName} is {distance} outside the safe zone.",
  emergencyNotificationDistanceKilometers: "{distance} km",
  emergencyNotificationDistanceMeters: "{distance} m",
  emergencyTestPatient: "Test patient",
  yourPatient: "Your patient",
};
const notificationHindi = {
  reminderNotificationTitle: "रिमाइंडर: {title}",
  reminderNotificationBody: "आपकी निर्धारित गतिविधि का समय हो गया है।",
  emergencyNotificationChannelName: "भटकने और आपातकालीन चेतावनियाँ",
  emergencyNotificationChannelDescription: "जब रोगी तय सुरक्षित क्षेत्र से बाहर जाए, तब जरूरी सूचनाएँ।",
  emergencyNotificationTitle: "आपातकाल: रोगी सुरक्षित क्षेत्र के बाहर है",
  emergencyNotificationBody: "{patientName} सुरक्षित क्षेत्र से {distance} बाहर है।",
  emergencyNotificationDistanceKilometers: "{distance} किमी",
  emergencyNotificationDistanceMeters: "{distance} मीटर",
  emergencyTestPatient: "परीक्षण रोगी",
  yourPatient: "आपका रोगी",
};
const notificationTelugu = {
  reminderNotificationTitle: "గుర్తుచూపు: {title}",
  reminderNotificationBody: "మీ నిర్ణయించిన కార్యకలాపానికి ఇది సమయం.",
  emergencyNotificationChannelName: "తిరుగుడు మరియు అత్యవసర హెచ్చరికలు",
  emergencyNotificationChannelDescription: "రోగి నిర్ణయించిన సురక్షిత ప్రాంతం దాటినప్పుడు అత్యవసర నోటిఫికేషన్‌లు.",
  emergencyNotificationTitle: "అత్యవసరం: రోగి సురక్షిత ప్రాంతం వెలుపల ఉన్నారు",
  emergencyNotificationBody: "{patientName} సురక్షిత ప్రాంతానికి {distance} బయట ఉన్నారు.",
  emergencyNotificationDistanceKilometers: "{distance} కి.మీ.",
  emergencyNotificationDistanceMeters: "{distance} మీటర్లు",
  emergencyTestPatient: "పరీక్ష రోగి",
  yourPatient: "మీ రోగి",
};
Object.assign(english, notificationEnglish);
Object.assign(hindi, notificationHindi);
Object.assign(telugu, notificationTelugu);

const caregiverDashboardDynamicEnglish = {
  moderate: "Moderate", recommendationNoHistory: "No previous activity history. Start with a simple memory activity.", recommendationLowPerformance: "{activity} performance is currently {score}%. Additional practice and caregiver support are recommended.", recommendationMediumPerformance: "{activity} performance is currently {score}%. Additional practice is recommended.", recommendationUnpracticedActivity: "{activity} has not been practiced recently, so broader cognitive training is recommended.", recommendationStablePerformance: "Recent cognitive performance is stable. Continue practicing {activity}.", recommendationMoodSupport: "A gentle and supportive approach may be helpful.", recommendationMoodPositive: "The patient appears to be in a positive mood.", recommendationMoodCalm: "The patient may benefit from a calm and simple activity.", recommendationMoodOkay: "The patient appears to be doing okay.", performanceDeclineAlertTitle: "{activity} Performance Decline", performanceDeclineAlertMessage: "Recent {activity} performance is lower than the previous trend. Monitor the next few activities.", performanceChangeAlertTitle: "{activity} Performance Change", performanceChangeAlertMessage: "Recent {activity} performance shows some decline. Continued activities will show whether the change continues.", performanceStableAlertTitle: "{activity} Performance Stable", performanceStableAlertMessage: "Recent {activity} performance does not show a significant decline.", performanceAlertNeedMoreSessions: "More completed {activity} activities are needed before a performance trend can be shown.", carePlanSummaryActions: "Recommended actions are based on current patient activity, trend, mood, reminder, and safety data.", carePlanSummaryStable: "The patient is currently stable. Continue regular cognitive activities and monitoring.", actionEncourageActivity: "Encourage {activity} activity", actionDecliningAccuracy: "{activity} accuracy declined from {previousScore}% to {recentScore}% across comparable recent sessions.", actionReviewMoodChanges: "Review recent mood changes", actionMoodChanged: "The latest mood is {mood}, which changed from the previous check-in.", actionMoodSupport: "The latest mood check-in is {mood}; a supportive follow-up may be helpful.", actionEncourageRegularCognitive: "Encourage regular cognitive activity", actionNoRecentActivity: "No completed cognitive activity has been recorded in the past 7 days.", actionNoActivityYet: "No completed cognitive activity has been recorded yet.", actionCheckReminderAdherence: "Check reminder adherence", actionReminderAdherence: "Reminder completion is {rate}% across the latest {count} recorded reminders.", actionFollowUpSafety: "Follow up on active safety alert", actionSafetyAttention: "A wandering safety alert is {status} and requires caregiver attention.", riskNeedSixSessions: "At least {count} completed activity sessions are needed before a trend can be shown.", riskNeedRepeatedSessions: "More repeated sessions within an activity are needed to compare performance periods.", riskDecliningExplanation: "Recent activity accuracy is lower than the previous comparable sessions. This is a performance trend, not a medical diagnosis.", riskImprovingExplanation: "Recent activity accuracy is higher than the previous comparable sessions.", riskStableExplanation: "Recent activity performance has remained relatively stable across comparable sessions.",
};
const caregiverDashboardDynamicHindi = {
  moderate: "मध्यम", recommendationNoHistory: "पहले की गतिविधि का इतिहास नहीं है। सरल स्मृति गतिविधि से शुरू करें।", recommendationLowPerformance: "{activity} का प्रदर्शन अभी {score}% है। अतिरिक्त अभ्यास और देखभालकर्ता सहायता की सलाह है।", recommendationMediumPerformance: "{activity} का प्रदर्शन अभी {score}% है। अतिरिक्त अभ्यास की सलाह है।", recommendationUnpracticedActivity: "{activity} का हाल में अभ्यास नहीं हुआ है, इसलिए व्यापक संज्ञानात्मक प्रशिक्षण की सलाह है।", recommendationStablePerformance: "हाल का संज्ञानात्मक प्रदर्शन स्थिर है। {activity} का अभ्यास जारी रखें।", recommendationMoodSupport: "कोमल और सहायक तरीका उपयोगी हो सकता है।", recommendationMoodPositive: "रोगी का मनोदशा सकारात्मक प्रतीत होती है।", recommendationMoodCalm: "रोगी को शांत और सरल गतिविधि से लाभ हो सकता है।", recommendationMoodOkay: "रोगी ठीक प्रतीत होता है।", performanceDeclineAlertTitle: "{activity} प्रदर्शन में गिरावट", performanceDeclineAlertMessage: "हाल का {activity} प्रदर्शन पिछले रुझान से कम है। अगली कुछ गतिविधियों पर नज़र रखें।", performanceChangeAlertTitle: "{activity} प्रदर्शन में बदलाव", performanceChangeAlertMessage: "हाल के {activity} प्रदर्शन में कुछ गिरावट है। आगे की गतिविधियाँ बताएँगी कि बदलाव जारी है या नहीं।", performanceStableAlertTitle: "{activity} प्रदर्शन स्थिर", performanceStableAlertMessage: "हाल के {activity} प्रदर्शन में उल्लेखनीय गिरावट नहीं दिखती।", performanceAlertNeedMoreSessions: "प्रदर्शन रुझान दिखाने के लिए {activity} की और पूर्ण गतिविधियाँ चाहिए।", carePlanSummaryActions: "सुझाए गए कार्य वर्तमान गतिविधि, रुझान, मनोदशा, रिमाइंडर और सुरक्षा जानकारी पर आधारित हैं।", carePlanSummaryStable: "रोगी अभी स्थिर है। नियमित संज्ञानात्मक गतिविधियाँ और निगरानी जारी रखें।", actionEncourageActivity: "{activity} गतिविधि के लिए प्रोत्साहित करें", actionDecliningAccuracy: "तुलनीय हाल के सत्रों में {activity} की सटीकता {previousScore}% से घटकर {recentScore}% हो गई।", actionReviewMoodChanges: "हाल के मनोदशा बदलाव देखें", actionMoodChanged: "नवीनतम मनोदशा {mood} है, जो पिछली जाँच से बदली है।", actionMoodSupport: "नवीनतम मनोदशा जाँच {mood} है; सहायक बातचीत उपयोगी हो सकती है।", actionEncourageRegularCognitive: "नियमित संज्ञानात्मक गतिविधि के लिए प्रोत्साहित करें", actionNoRecentActivity: "पिछले 7 दिनों में कोई पूर्ण संज्ञानात्मक गतिविधि दर्ज नहीं हुई।", actionNoActivityYet: "अभी कोई पूर्ण संज्ञानात्मक गतिविधि दर्ज नहीं हुई।", actionCheckReminderAdherence: "रिमाइंडर पालन जाँचें", actionReminderAdherence: "पिछले {count} दर्ज रिमाइंडरों में पूर्णता {rate}% है।", actionFollowUpSafety: "सक्रिय सुरक्षा चेतावनी पर फॉलो-अप करें", actionSafetyAttention: "भटकने की सुरक्षा चेतावनी {status} है और देखभालकर्ता का ध्यान चाहिए।", riskNeedSixSessions: "रुझान दिखाने के लिए कम से कम {count} पूर्ण गतिविधि सत्र चाहिए।", riskNeedRepeatedSessions: "प्रदर्शन अवधि की तुलना के लिए किसी गतिविधि में और दोहराए गए सत्र चाहिए।", riskDecliningExplanation: "हाल की गतिविधि सटीकता पिछले तुलनीय सत्रों से कम है। यह प्रदर्शन रुझान है, चिकित्सकीय निदान नहीं।", riskImprovingExplanation: "हाल की गतिविधि सटीकता पिछले तुलनीय सत्रों से बेहतर है।", riskStableExplanation: "हाल की गतिविधि का प्रदर्शन तुलनीय सत्रों में अपेक्षाकृत स्थिर रहा है।",
};
const caregiverDashboardDynamicTelugu = { ...caregiverDashboardDynamicEnglish, moderate: "మధ్యస్థం", recommendationNoHistory: "మునుపటి కార్యకలాప చరిత్ర లేదు. సరళమైన జ్ఞాపక కార్యకలాపంతో ప్రారంభించండి.", recommendationLowPerformance: "{activity} పనితీరు ప్రస్తుతం {score}% ఉంది. అదనపు అభ్యాసం మరియు సంరక్షకుల సహాయం సూచించబడింది.", recommendationMediumPerformance: "{activity} పనితీరు ప్రస్తుతం {score}% ఉంది. అదనపు అభ్యాసం సూచించబడింది.", recommendationUnpracticedActivity: "{activity}ను ఇటీవల అభ్యసించలేదు; కాబట్టి విస్తృత జ్ఞాన శిక్షణ సూచించబడింది.", recommendationStablePerformance: "ఇటీవలి జ్ఞాన పనితీరు స్థిరంగా ఉంది. {activity} అభ్యాసాన్ని కొనసాగించండి.", recommendationMoodSupport: "సున్నితమైన, సహాయక విధానం ఉపయోగపడవచ్చు.", recommendationMoodPositive: "రోగి మానసిక స్థితి సానుకూలంగా ఉంది.", recommendationMoodCalm: "రోగికి ప్రశాంతమైన, సరళమైన కార్యకలాపం ఉపయోగపడవచ్చు.", recommendationMoodOkay: "రోగి బాగానే ఉన్నట్లు కనిపిస్తున్నారు.", performanceDeclineAlertTitle: "{activity} పనితీరు తగ్గుదల", performanceDeclineAlertMessage: "ఇటీవలి {activity} పనితీరు మునుపటి ధోరణి కంటే తక్కువగా ఉంది. తదుపరి కొన్ని కార్యకలాపాలను గమనించండి.", performanceChangeAlertTitle: "{activity} పనితీరు మార్పు", performanceChangeAlertMessage: "ఇటీవలి {activity} పనితీరులో కొంత తగ్గుదల ఉంది. మార్పు కొనసాగుతుందో తదుపరి కార్యకలాపాలు తెలియజేస్తాయి.", performanceStableAlertTitle: "{activity} పనితీరు స్థిరంగా ఉంది", performanceStableAlertMessage: "ఇటీవలి {activity} పనితీరులో గణనీయమైన తగ్గుదల లేదు.", performanceAlertNeedMoreSessions: "పనితీరు ధోరణి చూపడానికి మరిన్ని పూర్తి చేసిన {activity} కార్యకలాపాలు అవసరం.", carePlanSummaryActions: "సూచించిన చర్యలు ప్రస్తుత రోగి కార్యకలాపం, ధోరణి, మానసిక స్థితి, గుర్తుచూపు మరియు భద్రత సమాచారంపై ఆధారపడి ఉంటాయి.", carePlanSummaryStable: "రోగి ప్రస్తుతం స్థిరంగా ఉన్నారు. క్రమమైన జ్ఞాన కార్యకలాపాలు మరియు పర్యవేక్షణ కొనసాగించండి.", actionEncourageActivity: "{activity} కార్యకలాపానికి ప్రోత్సహించండి", actionDecliningAccuracy: "తులనీయమైన ఇటీవలి సెషన్‌లలో {activity} ఖచ్చితత్వం {previousScore}% నుండి {recentScore}%కు తగ్గింది.", actionReviewMoodChanges: "ఇటీవలి మానసిక స్థితి మార్పులను చూడండి", actionMoodChanged: "తాజా మానసిక స్థితి {mood}; ఇది మునుపటి తనిఖీ నుండి మారింది.", actionMoodSupport: "తాజా మానసిక స్థితి తనిఖీ {mood}; సహాయకంగా మాట్లాడటం ఉపయోగపడవచ్చు.", actionEncourageRegularCognitive: "క్రమమైన జ్ఞాన కార్యకలాపానికి ప్రోత్సహించండి", actionNoRecentActivity: "గత 7 రోజులలో పూర్తి చేసిన జ్ఞాన కార్యకలాపం నమోదు కాలేదు.", actionNoActivityYet: "ఇంకా పూర్తి చేసిన జ్ఞాన కార్యకలాపం నమోదు కాలేదు.", actionCheckReminderAdherence: "గుర్తుచూపు పాటింపును తనిఖీ చేయండి", actionReminderAdherence: "చివరి {count} నమోదైన గుర్తుచూపులలో పూర్తి చేయడం {rate}% ఉంది.", actionFollowUpSafety: "సక్రియ భద్రత హెచ్చరికపై అనుసరించండి", actionSafetyAttention: "తిరుగుడు భద్రత హెచ్చరిక {status}లో ఉంది; సంరక్షకుల శ్రద్ధ అవసరం.", riskNeedSixSessions: "ధోరణి చూపడానికి కనీసం {count} పూర్తి చేసిన కార్యకలాప సెషన్‌లు అవసరం.", riskNeedRepeatedSessions: "పనితీరు కాలాలను పోల్చడానికి ఒక కార్యకలాపంలో మరిన్ని పునరావృత సెషన్‌లు అవసరం.", riskDecliningExplanation: "ఇటీవలి కార్యకలాప ఖచ్చితత్వం మునుపటి తులనీయ సెషన్‌ల కంటే తక్కువగా ఉంది. ఇది పనితీరు ధోరణి మాత్రమే, వైద్య నిర్ధారణ కాదు.", riskImprovingExplanation: "ఇటీవలి కార్యకలాప ఖచ్చితత్వం మునుపటి తులనీయ సెషన్‌ల కంటే మెరుగ్గా ఉంది.", riskStableExplanation: "ఇటీవలి కార్యకలాప పనితీరు తులనీయ సెషన్‌లలో సాపేక్షంగా స్థిరంగా ఉంది." };
Object.assign(english, {
  cognitiveActivities: "Mind Activities", dailyRoutineShort: "My Daily Routine",
  dailyRoutineRecallActivityName: "My Daily Routine", familyFamiliarity: "My Loved Ones",
  memoryActivityName: "Match Pictures", attentionActivityName: "Find the Picture", patternRecognitionActivityName: "Match Colours",
  objectRecognitionActivityName: "Everyday Objects", familyRelationship: "Relationship (optional)",
  routineHintsUsed: "hints", routineSkippedCount: "skipped",
  mindPhotoChoice: "Photo {number}",
  familiarNameAudio: "Voice recording (optional, up to 5 MB)",
  removeNameAudio: "Remove name recording",
});
Object.assign(hindi, {
  cognitiveActivities: "मन की गतिविधियाँ", dailyRoutineShort: "मेरी दिनचर्या",
  dailyRoutineRecallActivityName: "मेरी दिनचर्या", familyFamiliarity: "मेरे प्रियजन",
  memoryActivityName: "चित्र मिलाएँ", attentionActivityName: "चित्र खोजें", patternRecognitionActivityName: "रंग मिलाएँ",
  objectRecognitionActivityName: "रोज़मर्रा की वस्तुएँ", familyRelationship: "रिश्ता (वैकल्पिक)",
  routineHintsUsed: "संकेत", routineSkippedCount: "छोड़े",
  mindPhotoChoice: "तस्वीर {number}",
  familiarNameAudio: "आवाज़ की रिकॉर्डिंग (वैकल्पिक, 5 MB तक)",
  removeNameAudio: "नाम की रिकॉर्डिंग हटाएँ",
});
Object.assign(telugu, {
  cognitiveActivities: "మనసుకు వ్యాయామాలు", dailyRoutineShort: "నా దినచర్య",
  dailyRoutineRecallActivityName: "నా దినచర్య", familyFamiliarity: "నా ఆత్మీయులు",
  memoryActivityName: "జత చిత్రాలు", attentionActivityName: "చిత్రాన్ని కనుగొనండి", patternRecognitionActivityName: "రంగులు జత చేయండి",
  objectRecognitionActivityName: "రోజువారీ వస్తువులు", familyRelationship: "సంబంధం (ఐచ్ఛికం)",
  routineHintsUsed: "సూచనలు", routineSkippedCount: "దాటవేసినవి",
  mindPhotoChoice: "ఫొటో {number}",
  familiarNameAudio: "వాయిస్ రికార్డింగ్ (ఐచ్ఛికం, 5 MB వరకు)",
  removeNameAudio: "పేరు రికార్డింగ్ తొలగించండి",
});

const dictionaries = Object.freeze({
  "en-IN": Object.freeze({ ...english, ...patientProfileEnglish, ...patientReminderListEnglish, ...patientReminderOverlayEnglish, ...reminderManagerEnglish, ...caregiverDashboardEnglish, ...caregiverDashboardTemplatesEnglish, ...caregiverDashboardStatusEnglish, ...caregiverDashboardActivityEnglish, ...caregiverReportEnglish, ...caregiverDashboardDynamicEnglish, ...insightText(0) }),
  "hi-IN": Object.freeze({ ...english, ...patientProfileEnglish, ...patientReminderListEnglish, ...patientReminderOverlayEnglish, ...reminderManagerEnglish, ...hindi, ...patientProfileHindi, ...patientReminderListHindi, ...patientReminderOverlayHindi, ...reminderManagerHindi, ...caregiverDashboardHindi, ...caregiverDashboardTemplatesHindi, ...caregiverDashboardStatusHindi, ...caregiverDashboardActivityHindi, ...caregiverReportHindi, ...caregiverDashboardDynamicHindi, ...insightText(2) }),
  "te-IN": Object.freeze({ ...english, ...patientProfileEnglish, ...patientReminderListEnglish, ...patientReminderOverlayEnglish, ...reminderManagerEnglish, ...telugu, ...patientProfileTelugu, ...patientReminderListTelugu, ...patientReminderOverlayTelugu, ...reminderManagerTelugu, ...caregiverDashboardTelugu, ...caregiverDashboardAdditionalTelugu, ...caregiverDashboardTemplatesTelugu, ...caregiverDashboardStatusTelugu, ...caregiverDashboardActivityTelugu, ...caregiverReportTelugu, ...caregiverDashboardDynamicTelugu, ...insightText(1) }),
});

const interpolateUIText = (value, params) => {
  if (typeof value !== "string" || !params) return value;
  return value.replace(/\{(\w+)\}/g, (placeholder, name) => (
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : placeholder
  ));
};

export const getUIText = (language, key, params) => {
  const locale = dictionaries[normalizeUILanguage(language)];
  return interpolateUIText(locale[key] ?? english[key] ?? key, params);
};

// Existing callers import `uiText`; retain that API while normalizing language aliases.
export const uiText = getUIText;

Object.assign(english, {
  elderConnectHeadline: "Stay connected with your loved ones",
  elderConnectIntro: "Talk, share, and feel closer to family and friends.",
  elderQuickActions: "Quick Actions",
  callAnswered: "Answered",
  callMissed: "Missed",
  elderVideoCall: "Video Call",
  elderAudioCall: "Audio Call",
  elderMyConnections: "My Connections",
  elderAddConnection: "Add Connection",
  elderSearchConnections: "Search connections",
  elderNoMatchingConnections: "No matching connections.",
  elderManagementIntro: "Manage your connections and requests.",
  elderYourProfile: "Your profile",
  elderConnectionSummary: "Connection summary",
  elderTotalConnections: "Total connections",
  elderAccepted: "Accepted",
  elderRejected: "Rejected",
  elderSentRequests: "Sent Requests",
  elderNoSentRequests: "No sent requests awaiting a connection.",
  elderLoadConnectionsFailed: "Could not load your connections.",
  elderFamiliarPeople: "Familiar People",
  elderViewAll: "View All",
  elderViewProfile: "View profile",
  messagesIntro: "Chat, share voice messages, and stay in touch with your loved ones.",
  searchConversations: "Search conversations",
  conversations: "Conversations",
  newChat: "New Chat",
  recordVoiceShort: "Record Voice",
  voiceMessageLabel: "Voice message",
  emergencyCallTitle: "Emergency",
  emergencyCallHelp: "Call for Help",
  emergencyAddCaregiverPhone: "Add caregiver number",
  pauseVoiceMessage: "Pause voice message",
  seekVoiceMessage: "Seek voice message",
  voiceRecordingTime: "Recording time",
  stopToPreviewVoiceMessage: "Stop recording and preview",
  voiceMessagePreview: "Review voice message",
  discardVoiceDraft: "Delete recording",
  unableToSendVoiceMessage: "Could not send the voice message. Try again.",
  uploadProfilePhoto: "Upload profile photo",
  changeProfilePhoto: "Change profile photo",
  profilePhotoUpdated: "Profile photo updated.",
  profilePhotoFileHint: "JPEG, PNG, or WebP up to 5 MB.",
});
Object.assign(hindi, {
  elderConnectHeadline: "अपने प्रियजनों से जुड़े रहें",
  elderConnectIntro: "परिवार और दोस्तों से बात करें और उनके साथ अपनी बातें साझा करें।",
  elderQuickActions: "त्वरित विकल्प",
  callAnswered: "कॉल उठाई गई",
  callMissed: "मिस्ड कॉल",
  elderVideoCall: "वीडियो कॉल",
  elderAudioCall: "ऑडियो कॉल",
  elderMyConnections: "मेरे संपर्क",
  elderAddConnection: "संपर्क जोड़ें",
  elderSearchConnections: "संपर्क खोजें",
  elderNoMatchingConnections: "कोई संपर्क नहीं मिला।",
  elderManagementIntro: "अपने संपर्क और अनुरोध प्रबंधित करें।",
  elderYourProfile: "आपकी प्रोफ़ाइल",
  elderConnectionSummary: "संपर्क सारांश",
  elderTotalConnections: "कुल संपर्क",
  elderAccepted: "स्वीकृत",
  elderRejected: "अस्वीकृत",
  elderSentRequests: "भेजे गए अनुरोध",
  elderNoSentRequests: "कोई भेजा गया अनुरोध बाकी नहीं है।",
  elderLoadConnectionsFailed: "संपर्क लोड नहीं हो सके।",
  elderFamiliarPeople: "परिचित लोग",
  elderViewAll: "सभी देखें",
  elderViewProfile: "प्रोफ़ाइल देखें",
  messagesIntro: "अपने प्रियजनों से बात करें और वॉइस संदेश साझा करें।",
  searchConversations: "बातचीत खोजें",
  conversations: "बातचीत",
  newChat: "नई बातचीत",
  recordVoiceShort: "आवाज़ रिकॉर्ड करें",
  voiceMessageLabel: "वॉइस संदेश",
  emergencyCallTitle: "आपातकाल",
  emergencyCallHelp: "मदद के लिए कॉल करें",
  emergencyAddCaregiverPhone: "देखभालकर्ता का नंबर जोड़ें",
  pauseVoiceMessage: "वॉइस संदेश रोकें",
  seekVoiceMessage: "वॉइस संदेश में आगे या पीछे जाएँ",
  voiceRecordingTime: "रिकॉर्डिंग का समय",
  stopToPreviewVoiceMessage: "रिकॉर्डिंग रोकें और सुनें",
  voiceMessagePreview: "वॉइस संदेश सुनें",
  discardVoiceDraft: "रिकॉर्डिंग हटाएँ",
  unableToSendVoiceMessage: "वॉइस संदेश भेजा नहीं जा सका। फिर कोशिश करें।",
  uploadProfilePhoto: "प्रोफ़ाइल फ़ोटो अपलोड करें",
  changeProfilePhoto: "प्रोफ़ाइल फ़ोटो बदलें",
  profilePhotoUpdated: "प्रोफ़ाइल फ़ोटो अपडेट हो गई।",
  profilePhotoFileHint: "5 MB तक की JPEG, PNG या WebP फ़ाइल।",
});
Object.assign(telugu, {
  elderConnectHeadline: "మీ ప్రియమైన వారితో సన్నిహితంగా ఉండండి",
  elderConnectIntro: "కుటుంబం, స్నేహితులతో మాట్లాడండి, మీ విశేషాలు పంచుకోండి.",
  elderQuickActions: "త్వరిత ఎంపికలు",
  callAnswered: "కాల్ ఎత్తారు",
  callMissed: "మిస్డ్ కాల్",
  elderVideoCall: "వీడియో కాల్",
  elderAudioCall: "ఆడియో కాల్",
  elderMyConnections: "నా పరిచయాలు",
  elderAddConnection: "పరిచయం జోడించండి",
  elderSearchConnections: "పరిచయాలను వెతకండి",
  elderNoMatchingConnections: "సరిపోలే పరిచయాలు లేవు.",
  elderManagementIntro: "మీ పరిచయాలు మరియు అభ్యర్థనలను నిర్వహించండి.",
  elderYourProfile: "మీ ప్రొఫైల్",
  elderConnectionSummary: "పరిచయాల సారాంశం",
  elderTotalConnections: "మొత్తం పరిచయాలు",
  elderAccepted: "అంగీకరించినవి",
  elderRejected: "తిరస్కరించినవి",
  elderSentRequests: "పంపిన అభ్యర్థనలు",
  elderNoSentRequests: "పరిచయం కోసం వేచి ఉన్న అభ్యర్థనలు లేవు.",
  elderLoadConnectionsFailed: "మీ పరిచయాలను లోడ్ చేయలేకపోయాం.",
  elderFamiliarPeople: "పరిచయమైన వ్యక్తులు",
  elderViewAll: "అన్నీ చూడండి",
  elderViewProfile: "ప్రొఫైల్ చూడండి",
  messagesIntro: "మీ ప్రియమైన వారితో మాట్లాడండి, వాయిస్ సందేశాలు పంచుకోండి.",
  searchConversations: "సంభాషణలను వెతకండి",
  conversations: "సంభాషణలు",
  newChat: "కొత్త సంభాషణ",
  recordVoiceShort: "వాయిస్ రికార్డ్ చేయండి",
  voiceMessageLabel: "వాయిస్ సందేశం",
  emergencyCallTitle: "అత్యవసరం",
  emergencyCallHelp: "సహాయం కోసం కాల్ చేయండి",
  emergencyAddCaregiverPhone: "సంరక్షకుడి నంబర్ జోడించండి",
  pauseVoiceMessage: "వాయిస్ సందేశాన్ని పాజ్ చేయండి",
  seekVoiceMessage: "వాయిస్ సందేశంలో ముందుకు లేదా వెనక్కి వెళ్లండి",
  voiceRecordingTime: "రికార్డింగ్ సమయం",
  stopToPreviewVoiceMessage: "రికార్డింగ్ ఆపి వినండి",
  voiceMessagePreview: "వాయిస్ సందేశాన్ని వినండి",
  discardVoiceDraft: "రికార్డింగ్ తొలగించండి",
  unableToSendVoiceMessage: "వాయిస్ సందేశం పంపలేకపోయాం. మళ్లీ ప్రయత్నించండి.",
  uploadProfilePhoto: "ప్రొఫైల్ ఫోటోను అప్‌లోడ్ చేయండి",
  changeProfilePhoto: "ప్రొఫైల్ ఫోటోను మార్చండి",
  profilePhotoUpdated: "ప్రొఫైల్ ఫోటో నవీకరించబడింది.",
  profilePhotoFileHint: "5 MB వరకు JPEG, PNG లేదా WebP ఫైల్.",
});
