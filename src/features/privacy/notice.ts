// OWNER: Saransh. The ONE place for versioned notice and consent wording (DPDP s.5, s.6). English and Hindi.
// Pure data, no DB. When you change any wording that alters what we collect or why, bump NOTICE_VERSION:
// people then see the new text and consent is re-asked where `needsReconsent` says so (consent.ts).
// Hindi text is a working translation: have a qualified translator and legal review it before launch.

export const NOTICE_VERSION = "2026-12-11";
export type Lang = "en" | "hi";
export const LANGS: readonly Lang[] = ["en", "hi"];
export const parseLang = (v: unknown): Lang => (v === "hi" ? "hi" : "en");

/** Purposes a person can consent to. Mirrors the ConsentPurpose enum in prisma/schema/consent.prisma. */
export const CONSENT_PURPOSES = ["ACCOUNT", "EMAIL_NOTIFICATIONS", "MEMBER_VISIBILITY", "ORG_JOIN_SHARING", "EVENT_REGISTRATION_SHARING", "GUARDIAN", "PUSH_NOTIFICATIONS"] as const;
export type ConsentPurposeKey = (typeof CONSENT_PURPOSES)[number];

/** Required to give you an account at all. Everything else is optional and never a condition of using the service. */
export const REQUIRED_PURPOSES: readonly ConsentPurposeKey[] = ["ACCOUNT"];
/** Offered as unticked checkboxes at signup and changeable any time in /me/privacy. */
export const OPTIONAL_PURPOSES = ["EMAIL_NOTIFICATIONS", "MEMBER_VISIBILITY"] as const satisfies readonly ConsentPurposeKey[];
export type OptionalPurpose = (typeof OPTIONAL_PURPOSES)[number];

type Text = Record<Lang, string>;

export const PURPOSE_LABEL: Record<ConsentPurposeKey, Text> = {
  ACCOUNT: {
    en: "I have read the Privacy Notice and Terms, and I agree that GoodLoop may use my name, email and password to create and run my account.",
    hi: "मैंने गोपनीयता सूचना और नियम पढ़ लिए हैं, और मैं सहमत हूँ कि GoodLoop मेरा खाता बनाने और चलाने के लिए मेरे नाम, ईमेल और पासवर्ड का उपयोग कर सकता है।",
  },
  EMAIL_NOTIFICATIONS: {
    en: "Optional: email me announcements and join decisions from my organisations. I can stop this at any time.",
    hi: "वैकल्पिक: मेरे संगठनों की घोषणाएँ और जुड़ने के निर्णय मुझे ईमेल करें। मैं इसे कभी भी बंद कर सकता/सकती हूँ।",
  },
  MEMBER_VISIBILITY: {
    en: "Optional: show my name in the public member list of organisations I join. If unticked, I am hidden from those lists.",
    hi: "वैकल्पिक: मेरे द्वारा जुड़े संगठनों की सार्वजनिक सदस्य सूची में मेरा नाम दिखाएँ। यदि चुना नहीं गया, तो मैं उन सूचियों में छिपा रहूँगा/रहूँगी।",
  },
  ORG_JOIN_SHARING: {
    en: "When you join an organisation, its admins and owners can see your name and email so they can manage membership.",
    hi: "जब आप किसी संगठन से जुड़ते हैं, तो उसके एडमिन और स्वामी सदस्यता प्रबंधन के लिए आपका नाम और ईमेल देख सकते हैं।",
  },
  EVENT_REGISTRATION_SHARING: {
    en: "When you register for an event, its organiser can see your name and email so they can contact you about it.",
    hi: "जब आप किसी कार्यक्रम के लिए पंजीकरण करते हैं, तो आयोजक आपके नाम और ईमेल को देख सकते हैं ताकि वे आपसे संपर्क कर सकें।",
  },
  PUSH_NOTIFICATIONS: {
    en: "Optional: send notifications to this device. I can turn this off at any time.",
    hi: "वैकल्पिक: इस डिवाइस पर सूचनाएँ भेजें। मैं इसे कभी भी बंद कर सकता/सकती हूँ।",
  },
  GUARDIAN: {
    en: "A parent or legal guardian has consented to this person using GoodLoop.",
    hi: "माता-पिता या कानूनी अभिभावक ने इस व्यक्ति के GoodLoop उपयोग के लिए सहमति दी है।",
  },
};

/** Short itemised notice shown at signup (s.5): what, why, who, how long, rights, complaints. */
export const SIGNUP_NOTICE: Record<Lang, { title: string; intro: string; items: { what: string; why: string }[]; rights: string; link: string }> = {
  en: {
    title: "What we collect and why",
    intro: "GoodLoop is run in India and follows the Digital Personal Data Protection Act, 2023. We only collect what we need:",
    items: [
      { what: "Name, email, password (stored hashed)", why: "to create your account and let you log in" },
      { what: "Date of birth (checked, then discarded for adults)", why: "to confirm you are 18 or older" },
      { what: "Events you register for, organisations you join, chat messages you send", why: "to run volunteering events, membership and chat" },
      { what: "For organisations: name, state, district, phone number, Darpan ID and sector", why: "so a platform admin can check the organisation before approving it" },
    ],
    rights: "You can see, download, correct or delete your data, withdraw any consent as easily as you gave it, nominate someone to act for you, and complain to our Grievance Officer or the Data Protection Board of India.",
    link: "Read the full Privacy Notice",
  },
  hi: {
    title: "हम क्या एकत्र करते हैं और क्यों",
    intro: "GoodLoop भारत में चलाया जाता है और डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 का पालन करता है। हम केवल उतना ही एकत्र करते हैं जितना आवश्यक है:",
    items: [
      { what: "नाम, ईमेल, पासवर्ड (हैश करके सहेजा जाता है)", why: "आपका खाता बनाने और लॉगिन कराने के लिए" },
      { what: "जन्म तिथि (जाँची जाती है, वयस्कों के लिए सहेजी नहीं जाती)", why: "यह पुष्टि करने के लिए कि आप 18 वर्ष या उससे अधिक के हैं" },
      { what: "आपके पंजीकृत कार्यक्रम, जुड़े संगठन, भेजे गए चैट संदेश", why: "स्वयंसेवी कार्यक्रम, सदस्यता और चैट चलाने के लिए" },
      { what: "संगठनों के लिए: नाम, राज्य, ज़िला, फ़ोन नंबर, दर्पण आईडी और क्षेत्र", why: "ताकि स्वीकृति से पहले प्लेटफ़ॉर्म एडमिन संगठन की जाँच कर सके" },
    ],
    rights: "आप अपना डेटा देख, डाउनलोड, सही या हटा सकते हैं, किसी भी सहमति को उतनी ही आसानी से वापस ले सकते हैं जितनी आसानी से दी थी, अपनी ओर से कार्य करने के लिए किसी को नामित कर सकते हैं, और हमारे शिकायत अधिकारी या भारतीय डेटा संरक्षण बोर्ड से शिकायत कर सकते हैं।",
    link: "पूरी गोपनीयता सूचना पढ़ें",
  },
};

export const UI_TEXT: Record<Lang, { dobLabel: string; dobHelp: string; withdrawHint: string; optionalHeading: string; requiredHeading: string; switchLang: string }> = {
  en: {
    dobLabel: "Date of birth",
    dobHelp: "Used once to check you are 18 or older. We do not keep it for adults.",
    withdrawHint: "You can change or withdraw these choices at any time in Privacy settings.",
    optionalHeading: "Optional choices (your account works the same if you leave these unticked)",
    requiredHeading: "Required to create an account",
    switchLang: "हिन्दी में पढ़ें",
  },
  hi: {
    dobLabel: "जन्म तिथि",
    dobHelp: "केवल यह जाँचने के लिए एक बार उपयोग होती है कि आप 18 या उससे अधिक के हैं। वयस्कों के लिए इसे सहेजा नहीं जाता।",
    withdrawHint: "आप गोपनीयता सेटिंग में इन विकल्पों को कभी भी बदल या वापस ले सकते हैं।",
    optionalHeading: "वैकल्पिक विकल्प (इन्हें न चुनने पर भी आपका खाता उसी तरह काम करेगा)",
    requiredHeading: "खाता बनाने के लिए आवश्यक",
    switchLang: "Read in English",
  },
};

export const MINOR_BLOCKED: Text = {
  en: "GoodLoop accounts are for people aged 18 or older. Under-18 sign-up needs verified parent or guardian consent, which is not available yet.",
  hi: "GoodLoop खाते 18 वर्ष या उससे अधिक आयु के लोगों के लिए हैं। 18 से कम आयु के लिए माता-पिता या अभिभावक की सत्यापित सहमति आवश्यक है, जो अभी उपलब्ध नहीं है।",
};
