export interface LocalizedText {
  en: string;
  mr: string;
}

export interface HealthCondition {
  id: string;
  name: LocalizedText;
  commonAlias: LocalizedText;
  summary: LocalizedText;
  symptoms: {
    en: string[];
    mr: string[];
  };
  careAndTreatment: {
    en: string[];
    mr: string[];
  };
  exercises: {
    en: string[];
    mr: string[];
  };
  bloodDonationRule: LocalizedText;
  urgentWarning: LocalizedText;
}

export const HEALTH_CONDITIONS: HealthCondition[] = [
  {
    id: 'diabetes',
    name: { en: 'Diabetes (Sugar)', mr: 'मधुमेह (शुगर)' },
    commonAlias: { en: 'High Blood Glucose', mr: 'रक्तातील साखर वाढणे' },
    summary: {
      en: 'A chronic metabolic condition where blood sugar levels stay elevated due to reduced insulin production or insulin resistance.',
      mr: 'शरीरात इन्सुलिनचे प्रमाण कमी झाल्यामुळे किंवा त्याचा वापर नीट न झाल्यामुळे रक्तातील साखरेची पातळी वाढण्याचा आजार.',
    },
    symptoms: {
      en: [
        'Frequent urination and increased thirst',
        'Unexplained fatigue or slow-healing minor cuts',
        'Blurred vision or tingling in hands and feet',
      ],
      mr: [
        'वारंवार लघवीला होणे व जास्त तहान लागणे',
        'थकवा जाणवणे किंवा जखम भरण्यास वेळ लागणे',
        'दृष्टी अंधुक होणे किंवा हातापायांना मुंग्या येणे',
      ],
    },
    careAndTreatment: {
      en: [
        'Follow prescribed oral medicines or insulin schedules strictly without skipping doses.',
        'Eat balanced, fiber-rich meals (whole grains, leafy greens, sprouts) and limit refined sugar and sugary drinks.',
        'Monitor fasting and post-meal blood glucose regularly and inspect feet daily for small injuries.',
      ],
      mr: [
        'डॉक्टरांनी दिलेली औषधे किंवा इन्सुलिन वेळेवर घ्या; स्वतःहून डोस बंद करू नका.',
        'पालेभाज्या, कडधान्ये, फायबरयुक्त आहार घ्या आणि साखर, मिठाई व मैद्याचे पदार्थ टाळा.',
        'नियमितपणे उपाशीपोटी व जेवणानंतरची शुगर तपासा आणि पायांची स्वच्छता व काळजी घ्या.',
      ],
    },
    exercises: {
      en: [
        '30 minutes of brisk walking daily (especially 15 minutes after dinner)',
        'Gentle Surya Namaskar (3–5 rounds) or light stretching',
        'Anulom-Vilom Pranayama and Mandukasana (if comfortable)',
      ],
      mr: [
        'दररोज ३० मिनिटे वेगाने चालणे (जेवणानंतर १५ मिनिटे शतपावली फायदेशीर)',
        'सौम्य सूर्यनमस्कार (३–५ आवर्तने) किंवा हलके स्ट्रेचिंग',
        'अनुलोम-विलोम प्राणायाम आणि क्षमतेनुसार मंडूकासन',
      ],
    },
    bloodDonationRule: {
      en: 'People with well-controlled Type 2 diabetes managed by diet or oral tablets are often eligible after clinical screening; insulin-dependent donors are generally deferred.',
      mr: 'आहार किंवा गोळ्यांनी शुगर नियंत्रणात असल्यास वैद्यकीय तपासणीनंतर रक्तदान करता येऊ शकते; इन्सुलिन घेणाऱ्यांना सहसा रक्तदान टाळण्याचा सल्ला दिला जातो.',
    },
    urgentWarning: {
      en: 'Seek immediate medical care for severe dizziness, confusion, vomiting, or blood sugar below 70 mg/dL or above 300 mg/dL.',
      mr: 'अतिशय चक्कर येणे, गोंधळल्यासारखे वाटणे, उलट्या होणे किंवा शुगर ७० पेक्षा कमी व ३०० पेक्षा जास्त असल्यास तात्काळ डॉक्टरांना भेटा.',
    },
  },
  {
    id: 'asthma',
    name: { en: 'Asthma (Dama)', mr: 'दमा (अस्थमा)' },
    commonAlias: { en: 'Chronic Airway Inflammation', mr: 'श्वसनमार्गाचा आजार' },
    summary: {
      en: 'A respiratory condition in which airways narrow and produce extra mucus, causing wheezing, coughing, and shortness of breath.',
      mr: 'फुफ्फुसातील श्वसननलिका आकुंचन पावल्याने आणि कफ वाढल्याने श्वास घेण्यास त्रास होणारा आजार.',
    },
    symptoms: {
      en: [
        'Shortness of breath or chest tightness',
        'Whistling or wheezing sound while exhaling',
        'Persistent dry cough, especially at night or in cold weather',
      ],
      mr: [
        'श्वास घेण्यास त्रास होणे किंवा छातीत जड वाटणे',
        'श्वास सोडताना शिट्टीसारखा आवाज येणे',
        'रात्री किंवा थंड हवेत वाढणारा कोरडा खोकला',
      ],
    },
    careAndTreatment: {
      en: [
        'Keep your prescribed reliever/preventer inhaler accessible at all times and use a spacer if advised.',
        'Avoid triggers such as dust, incense/cigarette smoke, strong perfumes, and sudden cold air.',
        'Drink lukewarm water, take steam inhalation when congested, and wash bedding weekly.',
      ],
      mr: [
        'डॉक्टरांनी दिलेला इनहेलर (पंप) नेहमी सोबत ठेवा आणि नियमितपणे वेळेवर वापरा.',
        'धूळ, धूर, उग्र वास, पाळीव प्राण्यांचे केस आणि अतिथंड हवा यांपासून दूर राहा.',
        'कोमट पाणी प्या, नाक चोंदल्यास गरम पाण्याची वाफ घ्या आणि चादरी नियमित स्वच्छ धुवा.',
      ],
    },
    exercises: {
      en: [
        'Pursed-lip breathing and slow diaphragmatic (belly) breathing for 10 minutes',
        'Anulom-Vilom and Bhramari Pranayama (avoid forceful breath-holding)',
        'Gentle indoor walking or swimming in warm, humid air (stop if wheezing starts)',
      ],
      mr: [
        'पर्स-लिप ब्रीदिंग (ओठ अर्धवट मिटून संथ श्वास सोडणे) व दीर्घ श्वसन १० मिनिटे',
        'सौम्य अनुलोम-विलोम व भ्रामरी प्राणायाम (श्वास जास्त वेळ रोखून धरू नका)',
        'घरातील हलके चालणे किंवा मोकळ्या वातावरणात सौम्य व्यायाम (दम लागल्यास थांबा)',
      ],
    },
    bloodDonationRule: {
      en: 'Mild, well-controlled asthma without recent attacks or oral steroid use is usually eligible; active symptoms require waiting until fully settled.',
      mr: 'दमा सौम्य व नियंत्रणात असल्यास आणि अलीकडे अटॅक आला नसल्यास रक्तदान करता येते; त्रास सुरू असल्यास पूर्ण बरे होईपर्यंत थांबा.',
    },
    urgentWarning: {
      en: 'Go to emergency care immediately if rescue inhaler fails to relieve breathlessness, lips turn bluish, or speaking full sentences becomes difficult.',
      mr: 'इनहेलर घेऊनही श्वास मोकळा न झाल्यास, ओठ निळसर पडल्यास किंवा बोलताना श्वास तुटत असल्यास तात्काळ रुग्णालयात जा.',
    },
  },
  {
    id: 'hypertension',
    name: { en: 'High Blood Pressure (BP)', mr: 'उच्च रक्तदाब (BP)' },
    commonAlias: { en: 'Hypertension', mr: 'हायपरटेन्शन' },
    summary: {
      en: 'Persistently elevated force of blood against artery walls (commonly above 140/90 mmHg), straining the heart and blood vessels.',
      mr: 'रक्तवाहिन्यांवर रक्ताचा दाब सतत जास्त राहणे (साधारण १४०/९० पेक्षा अधिक), ज्यामुळे हृदयावर ताण येतो.',
    },
    symptoms: {
      en: [
        'Often has no early symptoms ("silent" condition)',
        'Occasional morning headache, dizziness, or neck heaviness',
        'Palpitations or nosebleeds during severe spikes',
      ],
      mr: [
        'अनेकदा सुरुवातीला कोणतीही लक्षणे दिसत नाहीत',
        'सकाळी डोके दुखणे, चक्कर येणे किंवा मान जड वाटणे',
        'अतिजास्त BP वाढल्यास धडधड होणे किंवा नाकातून रक्त येणे',
      ],
    },
    careAndTreatment: {
      en: [
        'Take prescribed blood pressure medication daily—never stop abruptly even when readings look normal.',
        'Reduce salt intake (avoid pickles, papad, packaged snacks) and add potassium-rich foods like bananas and leafy greens.',
        'Get 7–8 hours of sleep and check BP weekly on a calibrated monitor.',
      ],
      mr: [
        'BP ची गोळी दररोज वेळेवर घ्या; BP नॉर्मल वाटला तरी डॉक्टरांशिवाय औषध बंद करू नका.',
        'जेवणात मीठ कमी ठेवा (लोणचे, पापड, खारट पदार्थ टाळा) व केळी, पालेभाज्या घ्या.',
        'दररोज ७–८ तास शांत झोप घ्या आणि आठवड्यातून एकदा BP तपासा.',
      ],
    },
    exercises: {
      en: [
        '30 minutes of steady walking, cycling, or light aerobics 5 days a week',
        'Shavasana (corpse pose) and 10 minutes of guided relaxation',
        'Slow alternate-nostril breathing (avoid heavy weightlifting breath-holds)',
      ],
      mr: [
        'आठवड्यातून ५ दिवस ३० मिनिटे नियमित चालणे किंवा हलकी सायकलिंग',
        'शवासन आणि १० मिनिटे ध्यानधारणा (ताण कमी करण्यासाठी)',
        'संथ अनुलोम-विलोम प्राणायाम (खूप जड वजन उचलणे टाळा)',
      ],
    },
    bloodDonationRule: {
      en: 'Eligible if blood pressure is well-controlled within safe clinical bounds (typically < 160/100 mmHg) on stable medication.',
      mr: 'औषधांनी रक्तदाब नियंत्रणात असल्यास (रक्तदान केंद्राच्या मर्यादेत) वैद्यकीय तपासणीनंतर रक्तदान करता येते.',
    },
    urgentWarning: {
      en: 'Seek emergency help for chest pain, sudden weakness on one side, severe headache, or BP readings above 180/120 mmHg.',
      mr: 'छातीत दुखणे, एका बाजूला अशक्तपणा, तीव्र डोकेदुखी किंवा BP १८०/१२० च्या वर गेल्यास तात्काळ रुग्णालयात जा.',
    },
  },
  {
    id: 'anemia',
    name: { en: 'Anemia (Low Hemoglobin)', mr: 'रक्तक्षय (हिमोग्लोबिन कमतरता)' },
    commonAlias: { en: 'Iron & Red Cell Deficiency', mr: 'रक्ताची कमतरता' },
    summary: {
      en: 'A condition where the body lacks enough healthy red blood cells or hemoglobin to carry oxygen smoothly to tissues.',
      mr: 'शरीरातील तांबड्या रक्तपेशी किंवा हिमोग्लोबिन कमी झाल्यामुळे अवयवांना पुरेसा ऑक्सिजन न मिळणे.',
    },
    symptoms: {
      en: [
        'Constant tiredness, weakness, and shortness of breath on stairs',
        'Pale skin, pale lower eyelids, or brittle nails',
        'Dizziness, cold hands/feet, or rapid heartbeat',
      ],
      mr: [
        'सतत थकवा, अशक्तपणा व जिने चढताना दम लागणे',
        'चेहरा, नखे किंवा डोळ्यांच्या आतील भाग फिका पडणे',
        'चक्कर येणे, हातपाय थंड पडणे किंवा हृदयाचे ठोके वाढणे',
      ],
    },
    careAndTreatment: {
      en: [
        'Eat iron-rich foods daily: spinach, fenugreek, dates, black raisins, pomegranate, lentils, and jaggery.',
        'Pair iron foods with Vitamin C (lemon, amla, orange) to boost absorption; avoid tea/coffee right after meals.',
        'Consult a physician for CBC testing and iron/folic acid/B12 supplements if needed.',
      ],
      mr: [
        'रोजच्या आहारात पालक, मेथी, खजूर, काळे मनुके, डाळिंब, गूळ आणि कडधान्ये यांचा समावेश करा.',
        'लोह शोषले जाण्यासाठी लिंबू, आवळा, संत्री (व्हिटॅमिन सी) घ्या; जेवणानंतर लगेच चहा-कॉफी टाळा.',
        'डॉक्टरांच्या सल्ल्याने CBC तपासणी करून लोह, फॉलिक ॲसिड किंवा B12 गोळ्या घ्या.',
      ],
    },
    exercises: {
      en: [
        'Light morning walking (15–20 minutes) without over-exertion',
        'Gentle Pranayama and Viparita Karani (legs up the wall) for circulation',
        'Gradually increase exercise only as hemoglobin levels recover',
      ],
      mr: [
        'सकाळी १५–२० मिनिटे हलके चालणे (अतिश्रमाचा व्यायाम टाळा)',
        'सौम्य प्राणायाम आणि रक्ताभिसरणासाठी साधी योगासने',
        'हिमोग्लोबिन वाढल्यावरच व्यायामाची तीव्रता हळूहळू वाढवा',
      ],
    },
    bloodDonationRule: {
      en: 'Minimum hemoglobin of 12.5 g/dL is required to donate blood. Focus on recovery first before registering as an active donor.',
      mr: 'रक्तदानासाठी हिमोग्लोबिन किमान १२.५ g/dL असणे आवश्यक आहे. आधी हिमोग्लोबिन सुधारून मगच रक्तदान करा.',
    },
    urgentWarning: {
      en: 'Seek prompt medical care for fainting, severe breathlessness at rest, or chest pain.',
      mr: 'बेशुद्ध पडणे, बसल्या जागी दम लागणे किंवा छातीत दुखणे जाणवल्यास त्वरित डॉक्टरांकडे जा.',
    },
  },
  {
    id: 'thyroid',
    name: { en: 'Thyroid Disorder', mr: 'थायरॉईड आजार' },
    commonAlias: { en: 'Hypo / Hyperthyroidism', mr: 'हायपो / हायपरथायरॉईड' },
    summary: {
      en: 'Imbalance of thyroid hormones that regulate metabolism, body temperature, weight, mood, and heart rate.',
      mr: 'गळ्यातील थायरॉईड ग्रंथीमधून स्रवणाऱ्या संप्रेरकांचे संतुलन बिघडल्यामुळे चयापचय व उर्जेवर होणारा परिणाम.',
    },
    symptoms: {
      en: [
        'Unexplained weight gain or weight loss',
        'Fatigue, hair thinning, dry skin, or sensitivity to cold/heat',
        'Irregular heartbeat, mood shifts, or neck swelling',
      ],
      mr: [
        'विनाकारण वजन वाढणे किंवा अचानक वजन कमी होणे',
        'अशक्तपणा, केस गळणे, त्वचा कोरडी पडणे किंवा जास्त थंडी/उष्णता जाणवणे',
        'हृदयाचे ठोके अनियमित होणे किंवा गळ्याजवळ सूज येणे',
      ],
    },
    careAndTreatment: {
      en: [
        'Take morning thyroid tablets on an empty stomach with plain water, 45–60 minutes before tea or breakfast.',
        'Repeat TSH / T3 / T4 blood tests every 3–6 months as advised by your doctor.',
        'Use iodized salt in moderation and eat balanced protein, nuts, and whole foods.',
      ],
      mr: [
        'थायरॉईडची गोळी सकाळी उपाशीपोटी साध्या पाण्यासोबत घ्या व त्यानंतर ४५–६० मिनिटे काही खाऊ-पिऊ नका.',
        'डॉक्टरांच्या सल्ल्याने दर ३–६ महिन्यांनी TSH / T3 / T4 रक्ताची तपासणी करा.',
        'आहारात योग्य प्रमाणात आयोडिनयुक्त मीठ, प्रथिने व पौष्टिक अन्न घ्या.',
      ],
    },
    exercises: {
      en: [
        '30 minutes of brisk walking or low-impact cardio',
        'Ujjayi Pranayama, Bhujangasana (cobra pose), and gentle neck stretches',
        'Light strength training twice a week for metabolism support',
      ],
      mr: [
        'दररोज ३० मिनिटे वेगाने चालणे किंवा हलका कार्डिओ व्यायाम',
        'उज्जायी प्राणायाम, भुजंगासन आणि मानेचे सौम्य व्यायाम',
        'चयापचय सुधारण्यासाठी आठवड्यातून दोनदा हलका ताकद वाढवणारा व्यायाम',
      ],
    },
    bloodDonationRule: {
      en: 'Stable hypothyroidism on regular thyroxine replacement is typically eligible; untreated hyperthyroidism requires medical clearance.',
      mr: 'नियमित औषधांनी थायरॉईड नियंत्रणात असल्यास रक्तदान करता येते; अनियंत्रित आजारात डॉक्टरांचा सल्ला घ्या.',
    },
    urgentWarning: {
      en: 'Consult a doctor quickly for rapid heart rate, severe tremor, unexplained fever, or visible neck lump.',
      mr: 'हृदयाचे ठोके खूप वाढणे, हात थरथर कापणे किंवा गळ्यात गाठ दिसल्यास त्वरित डॉक्टरांना दाखवा.',
    },
  },
  {
    id: 'heart-cholesterol',
    name: { en: 'Heart Care & Cholesterol', mr: 'हृदयरोग व कोलेस्ट्रॉल' },
    commonAlias: { en: 'Cardiovascular Wellness', mr: 'हृदय व रक्तवाहिन्यांची काळजी' },
    summary: {
      en: 'High LDL cholesterol and plaque buildup narrow arteries over time, increasing the risk of chest pain and heart attacks.',
      mr: 'रक्तातील वाईट कोलेस्ट्रॉल वाढल्यामुळे रक्तवाहिन्या अरुंद होणे आणि हृदयविकाराचा धोका वाढणे.',
    },
    symptoms: {
      en: [
        'Often silent until arteries narrow significantly',
        'Chest heaviness or discomfort during brisk activity',
        'Unusual breathlessness or jaw/left-arm ache on exertion',
      ],
      mr: [
        'सुरुवातीला कोणतीही लक्षणे न दिसता कोलेस्ट्रॉल वाढू शकते',
        'चालताना किंवा श्रमाचे काम करताना छातीत जडपणा जाणवणे',
        'थोड्या कामातही दम लागणे किंवा डावा हात/जबडा दुखणे',
      ],
    },
    careAndTreatment: {
      en: [
        'Avoid trans fats, deep-fried foods, and excess ghee/butter; choose oats, walnuts, flaxseed, and steamed vegetables.',
        'Quit smoking/tobacco completely and follow prescribed statins or blood thinners strictly.',
        'Monitor lipid profile, blood pressure, and blood sugar annually.',
      ],
      mr: [
        'तळलेले पदार्थ, डालडा, अतिरिक्त तेल-तूप टाळा; ओट्स, अक्रोड, जवस व ताज्या भाज्या खा.',
        'तंबाखू व धूम्रपान पूर्णपणे बंद करा आणि डॉक्टरांची औषधे नियमित घ्या.',
        'दरवर्षी लिपिड प्रोफाइल, BP आणि शुगर तपासणी करून घ्या.',
      ],
    },
    exercises: {
      en: [
        'Doctor-approved 25–30 minutes of moderate flat-ground walking daily',
        'Deep breathing, meditation, and light stretching (avoid sudden heavy sprints)',
        'Warm up for 5 minutes before and cool down 5 minutes after activity',
      ],
      mr: [
        'डॉक्टरांच्या सल्ल्याने दररोज २५–३० मिनिटे सपाट रस्त्यावर मध्यम वेगाने चालणे',
        'दीर्घ श्वसन, ध्यानधारणा व हलके स्ट्रेचिंग (अचानक जोरदार धावणे टाळा)',
        'व्यायामापूर्वी ५ मिनिटे वॉर्म-अप आणि नंतर ५ मिनिटे विश्रांती घ्या',
      ],
    },
    bloodDonationRule: {
      en: 'People with prior heart attack, bypass surgery, or angina are permanently deferred for their own safety; uncomplicated cholesterol control may be eligible.',
      mr: 'ज्यांना यापूर्वी हृदयविकाराचा झटका किंवा बायपास शस्त्रक्रिया झाली आहे त्यांनी स्वतःच्या सुरक्षिततेसाठी रक्तदान करू नये.',
    },
    urgentWarning: {
      en: 'Call emergency services immediately for crushing chest pain, cold sweat, dizziness, or pain radiating to the left arm/back.',
      mr: 'छातीत तीव्र दुखणे, थंड घाम येणे, चक्कर येणे किंवा डाव्या हातात वेदना पसरल्यास तात्काळ रुग्णालयात जा.',
    },
  },
  {
    id: 'arthritis',
    name: { en: 'Joint Pain & Arthritis', mr: 'सांधेदुखी व संधिवात' },
    commonAlias: { en: 'Knee & Joint Stiffness', mr: 'गुडघे व सांध्यांची सूज' },
    summary: {
      en: 'Inflammation or wear-and-tear of cartilage in joints causing morning stiffness, swelling, and restricted movement.',
      mr: 'सांध्यांमधील सूज किंवा झीज झाल्यामुळे सकाळी सांधे आखडणे, दुखणे व हालचालीला त्रास होणे.',
    },
    symptoms: {
      en: [
        'Joint ache, tenderness, or warmth around knees, fingers, or back',
        'Morning stiffness lasting 20–30 minutes or more',
        'Clicking sound or reduced flexibility when bending joints',
      ],
      mr: [
        'गुडघे, बोटे किंवा कंबरेच्या सांध्यांत दुखणे व सूज येणे',
        'सकाळी उठल्यावर सांधे आखडलेले वाटणे',
        'सांधे वाकवताना कट-कट आवाज येणे किंवा लवचिकता कमी होणे',
      ],
    },
    careAndTreatment: {
      en: [
        'Maintain healthy body weight to reduce mechanical load on knees and hips.',
        'Use warm water compresses for chronic stiffness or cold packs during sudden swelling.',
        'Include Vitamin D, calcium, turmeric, and omega-3 foods; avoid prolonged cross-legged sitting if painful.',
      ],
      mr: [
        'गुडघ्यांवरील ताण कमी करण्यासाठी वजन नियंत्रणात ठेवा.',
        'सांधे आखडल्यास गरम पाण्याचा शेक घ्या किंवा अचानक सूज आल्यास बर्फाने शेका.',
        'व्हिटॅमिन D, कॅल्शियम, हळद व पौष्टिक आहार घ्या; त्रास होत असल्यास खाली मांडी घालणे टाळा.',
      ],
    },
    exercises: {
      en: [
        'Gentle range-of-motion ankle, knee, and wrist rotations while seated',
        'Straight-leg raises and quadriceps strengthening on a firm mat',
        'Low-impact walking on soft paths or warm-water hydrotherapy',
      ],
      mr: [
        'खुर्चीवर बसून पाय, गुडघे व मनगटांचे हलके गोलाकार व्यायाम',
        'गादीवर झोपून पाय सरळ वर उचलण्याचे (Quadriceps) व्यायाम',
        'सपाट व मऊ मैदानावर संथ चालणे (उड्या मारणे टाळा)',
      ],
    },
    bloodDonationRule: {
      en: 'Osteoarthritis without active fever or immune-suppressing drugs is usually eligible; rheumatoid arthritis on immunosuppressants requires medical review.',
      mr: 'साध्या सांधेदुखीत रक्तदान करता येते; परंतु संधिवाताची स्टिरॉइड/इम्युनोसप्रेसंट औषधे सुरू असल्यास डॉक्टरांचा सल्ला घ्या.',
    },
    urgentWarning: {
      en: 'See a doctor urgently if a single joint becomes hot, severely swollen, red, and accompanied by fever.',
      mr: 'एखाद्या सांध्यावर अचानक खूप लालसरपणा, गरमपणा, सूज आणि ताप आल्यास त्वरित डॉक्टरांना दाखवा.',
    },
  },
  {
    id: 'fever-viral',
    name: { en: 'Fever, Cold & Viral Care', mr: 'ताप, सर्दी व व्हायरल संसर्ग' },
    commonAlias: { en: 'Seasonal Flu & Infection', mr: 'हंगामी ताप व खोकला' },
    summary: {
      en: 'Temporary immune response to viral or bacterial infections causing fever, body ache, sore throat, and dehydration.',
      mr: 'व्हायरल किंवा जिवाणू संसर्गामुळे शरीराचे तापमान वाढणे, अंगदुखी, घसा खवखवणे व थकवा येणे.',
    },
    symptoms: {
      en: [
        'Body temperature above 100.4°F (38°C) with chills',
        'Body ache, headache, sore throat, or nasal congestion',
        'Loss of appetite and fatigue',
      ],
      mr: [
        '१००.४°F पेक्षा जास्त ताप व थंडी वाजणे',
        'अंगदुखी, डोकेदुखी, घसा दुखणे किंवा नाक चोंदणे',
        'भूक मंदावणे व अशक्तपणा वाटणे',
      ],
    },
    careAndTreatment: {
      en: [
        'Rest adequately and drink plenty of warm water, ORS, coconut water, or clear soups.',
        'Eat light, easily digestible meals (khichdi, dal-rice, steamed fruit) and do warm salt-water gargles.',
        'Do not self-medicate with antibiotics; consult a physician if fever lasts more than 48 hours.',
      ],
      mr: [
        'भरपूर विश्रांती घ्या आणि कोमट पाणी, ORS, नारळपाणी किंवा सूप भरपूर प्या.',
        'पचायला हलका आहार (खिचडी, वरण-भात) घ्या आणि घशासाठी कोमट मिठाच्या पाण्याच्या गुळण्या करा.',
        'स्वतःच्या मनाने अँटिबायोटिक्स घेऊ नका; २ दिवसांपेक्षा जास्त ताप राहिल्यास डॉक्टरांचा सल्ला घ्या.',
      ],
    },
    exercises: {
      en: [
        'Avoid strenuous workouts while fever is active—rest helps recovery fastest',
        'Practice gentle deep breathing once fever subsides',
        'Resume short 10-minute walks only after 2–3 fever-free days',
      ],
      mr: [
        'ताप असताना कोणताही कष्टाचा व्यायाम करू नका; विश्रांती गरजेची आहे',
        'ताप उतरल्यानंतर सौम्य दीर्घ श्वसन करा',
        'ताप पूर्ण जाऊन २–३ दिवस झाल्यावरच १० मिनिटे हलके चालणे सुरू करा',
      ],
    },
    bloodDonationRule: {
      en: 'Wait at least 14 days after full recovery and stopping antibiotics/fever medications before donating blood.',
      mr: 'ताप पूर्ण बरा झाल्यावर आणि औषधे बंद झाल्यानंतर किमान १४ दिवसांनीच रक्तदान करावे.',
    },
    urgentWarning: {
      en: 'Seek urgent medical attention for high fever (>103°F), persistent vomiting, rash, stiff neck, or difficulty breathing.',
      mr: '१०३°F पेक्षा जास्त ताप, सतत उलट्या, अंगावर पुरळ, मान आखडणे किंवा श्वास घेण्यास त्रास झाल्यास त्वरित रुग्णालयात जा.',
    },
  },
];
