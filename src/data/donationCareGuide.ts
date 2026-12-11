export interface DonationCareItem {
  title: { en: string; mr: string };
  detail: { en: string; mr: string };
}

export const PRE_DONATION_GUIDE: DonationCareItem[] = [
  {
    title: {
      en: 'Drink 500 ml of Water Before Arriving',
      mr: 'रक्तदानापूर्वी ५०० मि.ली. पाणी प्या',
    },
    detail: {
      en: 'Good hydration keeps blood pressure steady and prevents dizziness during collection.',
      mr: 'पुरेसे पाणी प्यायल्याने रक्तदाब स्थिर राहतो आणि चक्कर येत नाही.',
    },
  },
  {
    title: {
      en: 'Eat a Healthy Iron-Rich Meal (2–3 Hours Prior)',
      mr: 'रक्तदानाच्या २-३ तास आधी पौष्टिक व लोहयुक्त आहार घ्या',
    },
    detail: {
      en: 'Never donate on an empty stomach. Include roti, dal, green vegetables, poha, or fruits—avoid very oily food.',
      mr: 'रिकाम्या पोटी रक्तदान करू नका. पोळी-भाजी, डाळ, पालेभाज्या, पोहे किंवा फळे घ्या; अति तेलकट टाळा.',
    },
  },
  {
    title: {
      en: 'Get 7+ Hours of Sleep & Avoid Alcohol (24 Hours)',
      mr: 'किमान ७ तास झोप घ्या व २४ तास मद्यपान टाळा',
    },
    detail: {
      en: 'Avoid smoking for 2 hours prior and alcohol for 24 hours before donating blood.',
      mr: 'रक्तदानापूर्वी २ तास धूम्रपान आणि २४ तास मद्यपान टाळा.',
    },
  },
  {
    title: {
      en: 'Carry Photo ID & List of Any Medications',
      mr: 'ओळखपत्र व सध्या घेत असलेल्या औषधांची माहिती सोबत ठेवा',
    },
    detail: {
      en: 'Inform the blood bank doctor if you take BP, diabetes, thyroid, or antibiotic medicines.',
      mr: 'तुम्ही बीपी, शुगर, थायरॉईड किंवा अँटिबायोटिक्स घेत असाल तर डॉक्टरांना नक्की सांगा.',
    },
  },
];

export const POST_DONATION_GUIDE: DonationCareItem[] = [
  {
    title: {
      en: 'Rest 10–15 Minutes & Have Refreshments',
      mr: '१०-१५ मिनिटे विश्रांती घ्या आणि फळे/ज्यूस घ्या',
    },
    detail: {
      en: 'Sit comfortably in the donor observation area with juice, biscuits, or fruit before standing up.',
      mr: 'लगेच उठू नका; रक्तदान केंद्रातील ज्यूस, फळे किंवा बिस्किटे खाऊन १५ मिनिटे बसा.',
    },
  },
  {
    title: {
      en: 'Drink Extra Fluids for the Next 24–48 Hours',
      mr: 'पुढील २४-४८ तास भरपूर पाणी व द्रव पदार्थ घ्या',
    },
    detail: {
      en: 'Water, coconut water, buttermilk, and lemon juice help restore blood plasma volume within 24 hours.',
      mr: 'पाणी, नारळपाणी, ताक आणि लिंबू सरबत घेतल्याने रक्तातील द्रव प्रमाण लवकर भरून निघते.',
    },
  },
  {
    title: {
      en: 'Avoid Heavy Lifting & Intense Gym for 24 Hours',
      mr: '२४ तास जड वजन उचलणे व कठीण व्यायाम टाळा',
    },
    detail: {
      en: 'Keep the arm bandage on for 4–6 hours and skip heavy workouts or running for the rest of the day.',
      mr: 'हातावरील बँडेज ४-६ तास ठेवा आणि दिवसभर जड काम किंवा जिम टाळा.',
    },
  },
  {
    title: {
      en: 'Replenish Iron & Vitamin C Over Next 2 Weeks',
      mr: 'पुढील २ आठवडे लोह (Iron) व व्हिटॅमिन-सी युक्त आहार घ्या',
    },
    detail: {
      en: 'Eat spinach, dates (khajoor), pomegranate, jaggery, citrus fruits, or sprouts to rebuild red blood cells.',
      mr: 'पालक, खजूर, डाळिंब, गूळ-शेंगदाणे, आवळा आणि मोड आलेली कडधान्ये खा.',
    },
  },
];
