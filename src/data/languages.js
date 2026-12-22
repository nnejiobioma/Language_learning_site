import { spanishAllUnits } from './spanishCurriculum';
import { spanishFlashcards } from './spanishFlashcards';
import { spanishCultureVault } from './spanishCultureVault';
import { finnishAllUnits } from './finnishCurriculum';
import { finnishFlashcards } from './finnishFlashcards';
import { finnishCultureVault } from './finnishCultureVault';
import { frenchAllUnits } from './frenchCurriculum';
import { frenchFlashcards } from './frenchFlashcards';
import { frenchCultureVault } from './frenchCultureVault';
import { pidginAllUnits } from './pidginCurriculum';
import { pidginFlashcards } from './pidginFlashcards';
import { pidginCultureVault } from './pidginCultureVault';
import { hausaAllUnits } from './hausaCurriculum';
import { igboAllUnits } from './igboCurriculum';
import { yorubaAllUnits } from './yorubaCurriculum';
import { germanAllUnits } from './germanCurriculum';
import { germanFlashcards } from './germanFlashcards';
import { germanCultureVault } from './germanCultureVault';
import { portugueseAllUnits } from './portugueseCurriculum';
import { portugueseFlashcards } from './portugueseFlashcards';
import { portugueseCultureVault } from './portugueseCultureVault';
import { swedishAllUnits } from './swedishCurriculum';
import { swedishFlashcards } from './swedishFlashcards';
import { swedishCultureVault } from './swedishCultureVault';
import { japaneseAllUnits } from './japaneseCurriculum';
import { japaneseFlashcards } from './japaneseFlashcards';
import { japaneseCultureVault } from './japaneseCultureVault';
import { mandarinAllUnits } from './mandarinCurriculum';
import { mandarinFlashcards } from './mandarinFlashcards';
import { mandarinCultureVault } from './mandarinCultureVault';

// Editable content (changed through the in-app editors)
import languagesMetaCms from './cms/languages_meta.json';
import leaderboardCms from './cms/leaderboard.json';
import spanishCms from './cms/curricula/spanish.json';
import frenchCms from './cms/curricula/french.json';
import germanCms from './cms/curricula/german.json';
import japaneseCms from './cms/curricula/japanese.json';
import mandarinCms from './cms/curricula/mandarin.json';
import pidginCms from './cms/curricula/pidgin.json';
import yorubaCms from './cms/curricula/yoruba.json';
import portugueseCms from './cms/curricula/portuguese.json';
import swedishCms from './cms/curricula/swedish.json';
import finnishCms from './cms/curricula/finnish.json';
import igboCms from './cms/curricula/igbo.json';
import hausaCms from './cms/curricula/hausa.json';
import { attachLessons } from './courseLessons';

// One file per lesson (see courseLessons.js), read at build time.
const LESSON_MODULES = import.meta.glob('./cms/lessons/*.json', { eager: true, import: 'default' });
const LESSON_FILES = Object.values(LESSON_MODULES);

// Where each lesson is stored, for the in-app lesson editor:
// lesson id -> { path, language, unit, order }
export const LESSON_SOURCES = Object.fromEntries(
  Object.entries(LESSON_MODULES)
    .filter(([, l]) => l && l.id)
    .map(([key, l]) => [
      l.id,
      { path: `src/data/cms/lessons/${key.split('/').pop()}`, language: l.language, unit: l.unit, order: l.order }
    ])
);

export const CMS_CURRICULA = Object.fromEntries(
  Object.entries({
    spanish: spanishCms,
    french: frenchCms,
    german: germanCms,
    japanese: japaneseCms,
    mandarin: mandarinCms,
    pidgin: pidginCms,
    yoruba: yorubaCms,
    portuguese: portugueseCms,
    swedish: swedishCms,
    finnish: finnishCms,
    igbo: igboCms,
    hausa: hausaCms
  }).map(([id, doc]) => [id, attachLessons(doc, LESSON_FILES)])
);

const RAW_LANGUAGES = {
  spanish: {
    id: "spanish",
    name: "Spanish",
    nativeName: "Español",
    motto: "The vibrant language of Cervantes, spoken across 20+ countries and 500M+ people worldwide.",
    flag: "🇪🇸",
    badge: "/images/spanish_badge.jpg",
    accentColor: "#ef4444", // vibrant crimson
    secondaryColor: "#f59e0b", // warm gold
    greeting: "¡Hola! ¿Cómo estás?",
    description: "Master Spanish through the official MCER / Instituto Cervantes curriculum spanning 20 leveled units across A1 (Beginner), A2 (Elementary), B1 (Intermediate), B2 (Upper-Intermediate), and C1/C2 (Mastery).",
    cultureVault: spanishCultureVault,
    flashcards: spanishFlashcards,
    units: spanishAllUnits
  },

  french: {
    id: "french",
    name: "French",
    nativeName: "Français",
    motto: "The language of diplomacy, romance, gastronomy, and international arts.",
    flag: "🇫🇷",
    badge: "/images/french_badge.jpg",
    accentColor: "#2563eb", // royal Paris blue
    secondaryColor: "#f43f5e", // chic rose
    greeting: "Bonjour ! Comment allez-vous ?",
    description: "Immerse yourself in French culture with Parisian elegance, café dialogue, and fluent pronunciation secrets.",
    cultureVault: frenchCultureVault,
    flashcards: frenchFlashcards,
    units: frenchAllUnits
  },

  german: {
    id: "german",
    name: "German",
    nativeName: "Deutsch",
    motto: "The powerhouse language of engineering, philosophy, literature, and European commerce.",
    flag: "🇩🇪",
    badge: "/images/german_badge.jpg",
    accentColor: "#f59e0b", // warm amber gold
    secondaryColor: "#1e293b", // slate black
    greeting: "Guten Tag! Wie geht es Ihnen?",
    description: "Master German through the official BAMF Rahmencurriculum (Integrationskurs DaZ) and DeuFöV Berufssprachkurse spanning 10 leveled units across A1, A2, B1, B2, and C1/C2 (TestDaF/DSH).",
    cultureVault: germanCultureVault,
    flashcards: germanFlashcards,
    units: germanAllUnits
  },

  japanese: {
    id: "japanese",
    name: "Japanese",
    nativeName: "日本語 (Nihongo)",
    motto: "The graceful language of harmony, anime, ancient Shinto shrines, and cutting-edge innovation.",
    flag: "🇯🇵",
    badge: "/images/japanese_badge.jpg",
    accentColor: "#ec4899", // sakura pink
    secondaryColor: "#dc2626", // torii crimson
    greeting: "こんにちは！お元気ですか？",
    description: "Master Japanese through the official JF Standard (Japan Foundation) and JLPT (N5 to N2) / MEXT national framework, featuring 6 leveled units, 24 lessons, 240 leveled flashcards, and official CBT examination simulation.",
    cultureVault: japaneseCultureVault,
    flashcards: japaneseFlashcards,
    units: japaneseAllUnits
  },

  mandarin: {
    id: "mandarin",
    name: "Mandarin Chinese",
    nativeName: "中文 (Zhōngwén)",
    motto: "The profound language of ancient dynasties, modern global trade, and over 1.1 billion speakers.",
    flag: "🇨🇳",
    badge: "/images/mandarin_badge.jpg",
    accentColor: "#dc2626", // imperial red
    secondaryColor: "#eab308", // dragon gold
    greeting: "你好！你吃了吗？(Nǐ hǎo!)",
    description: "Learn Mandarin Chinese structured with the official GF 0025-2021 standards (HSK 1-9 & HSKK oral exam) governed by the Ministry of Education (PRC) & CLEC, covering Syllables, Characters, Vocabulary, Grammar, and Cultural Pragmatics.",
    cultureVault: mandarinCultureVault,
    flashcards: mandarinFlashcards,
    units: mandarinAllUnits
  },

  pidgin: {
    id: "pidgin",
    name: "Nigerian Pidgin",
    nativeName: "Naija Pidgin",
    motto: "The most expressive, energetic lingua franca across West Africa!",
    flag: "🇳🇬",
    badge: "/images/pidgin_badge.jpg",
    accentColor: "#10b981", // vibrant emerald
    secondaryColor: "#f59e0b", // warm yellow bus gold
    greeting: "How you dey!",
    description: "Learn the vibrant language spoken by over 75 million people across Nigeria, West Africa, and global Afrobeat culture — structured with the NERDC 4-Tier Oracy, Grammar, and Literature framework.",
    cultureVault: pidginCultureVault,
    flashcards: pidginFlashcards,
    units: pidginAllUnits
  },

  yoruba: {
    id: "yoruba",
    name: "Yoruba",
    nativeName: "Èdè Yorùbá",
    motto: "A tonal, poetic language of royal traditions, respect, and ancient wisdom.",
    flag: "👑",
    badge: "/images/yoruba_badge.jpg",
    accentColor: "#3b82f6", // royal blue
    secondaryColor: "#eab308", // regal gold
    greeting: "Báwo ni o!",
    description: "Discover one of Africa's most influential languages, renowned for its melodic tones, respect systems (ọ̀wọ̀), and rich philosophical proverbs.",
    cultureVault: {
      proverbOfDay: {
        proverb: "Ilé l’à ń wò k’á tó sọmọ l’órúkọ.",
        translation: "One must consider family lineage, circumstances and character before giving a child a name.",
        context: "Yoruba names always have deep spiritual and contextual meanings that tell a story of the family's journey."
      },
      slangs: [
        { term: "Ṣe dáadáa ni?", meaning: "Is everything good with you? (Warm, standard check-in)", example: "Ẹ kú àárọ̀, ṣe dáadáa ni gbogbo nǹkan?" },
        { term: "O jẹ́ gbà!", meaning: "You nailed it! / You are unbeatable! (Expression of praise)", example: "Bí o ṣe kọrin yẹn, o jẹ́ gbà púpọ̀!" },
        { term: "Kò sí wàhálà", meaning: "There is no trouble / No problem whatsoever.", example: "Kò sí wàhálà rárá, màá wá lọ́la." },
        { term: "Mo dúpẹ́", meaning: "I thank you / Gratitude.", example: "Mo dúpẹ́ púpọ̀ fún oúnjẹ dídùn yìí." }
      ],
      cultureTips: [
        { title: "The Honorific 'Ẹ' vs Casual 'O'", description: "In Yoruba culture, respect (Ọ̀wọ̀) is supreme. When speaking to an elder, prefix with 'Ẹ' (plural/honorific), e.g. 'Ẹ kú àárọ̀' rather than 'O kú àárọ̀'." },
        { title: "The Tones: Do - Re - Mi", description: "Yoruba is a tonal language with three musical pitches: Low (À), Mid (A), and High (Á)." }
      ]
    },
    flashcards: [
      { id: "y-fc-1", front: "Báwo ni?", phonetic: "BAA-woh-nee", back: "How are you? / How are things?", category: "Greetings", example: "Ọ̀rẹ́ mi, báwo ni?" },
      { id: "y-fc-2", front: "Ẹ kú àárọ̀", phonetic: "Eh-koo-ah-rahn", back: "Good morning (Respectful / Plural)", category: "Greetings", example: "Ẹ kú àárọ̀ mà/sà." },
      { id: "y-fc-3", front: "Ẹ ṣeé púpọ̀", phonetic: "Eh-shay-POO-paw", back: "Thank you very much (Respectful)", category: "Courtesy", example: "Ẹ ṣeé púpọ̀ fún ìrànwọ́ yín." },
      { id: "y-fc-4", front: "Orúkọ mi ni...", phonetic: "Oh-roo-kaw-mee-nee", back: "My name is...", category: "Identity", example: "Orúkọ mi ni Fémi." },
      { id: "y-fc-5", front: "O dábọ̀", phonetic: "Oh-DAH-baw", back: "Goodbye / Until we meet again", category: "Farewell", example: "O dábọ̀, títí di ìgbà mìíràn." }
    ],
    units: yorubaAllUnits
  },

  portuguese: {
    id: "portuguese",
    name: "Portuguese",
    nativeName: "Português",
    motto: "The melodic language of maritime explorers, fado ballads, and 260M+ speakers worldwide.",
    flag: "🇵🇹",
    badge: "/images/portuguese_badge.jpg",
    accentColor: "#059669",
    secondaryColor: "#dc2626",
    greeting: "Olá! Como está?",
    description: "Master Portuguese through the official Adult Vocational Syllabus (PLA / IEFP Standard) and Primary/Secondary School Syllabus (DGE Standard) across 6 units (30 lessons), 240 flashcards, and CAPLE CIPLE/DIPLE CBT exam simulations.",
    cultureVault: portugueseCultureVault,
    flashcards: portugueseFlashcards,
    units: portugueseAllUnits
  },

  swedish: {
    id: "swedish",
    name: "Swedish",
    nativeName: "Svenska",
    motto: "The harmonious Nordic tongue of balance (Lagom), archipelago islands, and innovation.",
    flag: "🇸🇪",
    badge: "/images/swedish_badge.jpg",
    accentColor: "#0284c7",
    secondaryColor: "#eab308",
    greeting: "Hej! Hur mår du?",
    description: "Master Swedish through official Skolverket and UHR curricula: Track A (SFI Kurs B–D, SVA & Tisus Standard) and Track B (Grundskolan Lgr22 & Gymnasiet SVA 3) across 6 units (24 lessons), 240 flashcards, culture vault, and CBT exam simulations.",
    cultureVault: swedishCultureVault,
    flashcards: swedishFlashcards,
    units: swedishAllUnits
  },

  finnish: {
    id: "finnish",
    name: "Finnish",
    nativeName: "Suomi",
    motto: "The mystical Uralic language of resilient grit (Sisu), midnight suns, and thousand lakes.",
    flag: "🇫🇮",
    badge: "/images/finnish_badge.jpg",
    accentColor: "#0ea5e9",
    secondaryColor: "#64748b",
    greeting: "Hei! Mitä kuuluu?",
    description: "Discover Finnish with Northern Lights wonders, sauna etiquette, and unique phonetic harmony.",
    cultureVault: finnishCultureVault,
    flashcards: finnishFlashcards,
    units: finnishAllUnits
  },

  igbo: {
    id: "igbo",
    name: "Igbo",
    nativeName: "Asụsụ Igbo",
    motto: "The entrepreneurial, rhythmic tonal language of southeastern Nigeria and rich masquerade heritage.",
    flag: "🦅",
    badge: "/images/igbo_badge.jpg",
    accentColor: "#16a34a",
    secondaryColor: "#b91c1c",
    greeting: "Kedụ kwanụ! Ị dị mma?",
    description: "Master Igbo greetings, respect for elders, vibrant commercial trade phrases, and deep philosophical proverbs.",
    cultureVault: {
      proverbOfDay: {
        proverb: "Onye na-amaghị ebe mmiri si mawa ya agaghị ama ebe ọ ga-akwụsị ịma ya.",
        translation: "One who does not know where rain began beating him will not know where it stopped beating him.",
        context: "Chinua Achebe's iconic Igbo proverb reminding one to understand their history, identity, and beginnings."
      },
      slangs: [
        { term: "Kedụ?", meaning: "How are you? / What's happening? (The universal greeting)", example: "Nwanna, kedụ kwanụ?" },
        { term: "Daalụ", meaning: "Thank you / Well done", example: "Daalụ nke ukwuu maka enyemaka gị." },
        { term: "Ọfụma", meaning: "Fine / Good / Well", example: "Adị m ọfụma, daalụ." },
        { term: "Ndewoo", meaning: "Respectful polite greeting to someone arriving or working", example: "Ndewoo nne m, kedu ka ị mere?" },
        { term: "Nwanna", meaning: "Brother / Kinsman / Friend", example: "Nwanna, bia ka anyị rie nri." }
      ],
      cultureTips: [
        { title: "The Sacred Kola Nut (Ọjị)", description: "In Igbo culture: 'Onye wetara ọjị, wetara ndụ' (He who brings kola brings life). Presenting kola nut to a guest is the ultimate sign of hospitality, blessing, and good faith." },
        { title: "The Tones in Igbo", description: "Igbo is a tonal language. High, low, and downstepped tones create completely different meanings for words with identical spelling!" }
      ]
    },
    flashcards: [
      { id: "ig-fc-1", front: "Kedụ?", phonetic: "keh-DOO", back: "How are you? / How is it?", category: "Greetings", example: "Kedụ kwanụ, nwanne m?" },
      { id: "ig-fc-2", front: "Ndewoo", phonetic: "n-deh-WOH", back: "Greetings / Hello (Polite)", category: "Greetings", example: "Ndewoo, unu anwụla." },
      { id: "ig-fc-3", front: "Daalụ rinne", phonetic: "DAH-loo REEN-neh", back: "Thank you very much", category: "Courtesy", example: "Daalụ rinne maka nri a." },
      { id: "ig-fc-4", front: "Aha m bụ...", phonetic: "AH-hah m BOO", back: "My name is...", category: "Identity", example: "Aha m bụ Chidi." },
      { id: "ig-fc-5", front: "Ka ọ dị", phonetic: "KAH oh DEE", back: "Goodbye / Until later", category: "Farewell", example: "Ka ọ dị, ka chi foo." }
    ],
    units: igboAllUnits
  },

  hausa: {
    id: "hausa",
    name: "Hausa",
    nativeName: "Harshen Hausa",
    motto: "The major Afroasiatic trade language spoken by 80M+ people across West & Central Africa.",
    flag: "🌍",
    badge: "/images/hausa_badge.jpg",
    accentColor: "#b45309",
    secondaryColor: "#1d4ed8",
    greeting: "Sannu! Yaya kake?",
    description: "Discover Hausa with trans-Saharan trade warmth, royal Emirates greetings, and market eloquence.",
    cultureVault: {
      proverbOfDay: {
        proverb: "Komi ya yi nisa, zai dawo kusa.",
        translation: "However far a journey or circumstance goes, it will eventually return near.",
        context: "A proverb counseling patience, endurance, and knowing that events run full circles."
      },
      slangs: [
        { term: "Sannu", meaning: "Hello / Well done / Greetings", example: "Sannu da aiki! (Well done with your work!)" },
        { term: "Nagode", meaning: "Thank you / Gratitude", example: "Nagode sosai da taimakonka." },
        { term: "Lafiya lau", meaning: "Very well / In peace / Fine", example: "Yaya gida? — Lafiya lau!" },
        { term: "Yauwa!", meaning: "Great! / Exactly! / That's right!", example: "Yauwa, kin yi daidai!" },
        { term: "Sai an jima", meaning: "See you later / Goodbye", example: "Sai an jima, mu kwana lafiya." }
      ],
      cultureTips: [
        { title: "The Respectful 'Gaisuwa' Salutation", description: "In Hausa culture, greetings are comprehensive and cordial, inquiring about health ('lafiya'), family, and work before moving to any business." },
        { title: "Trans-Saharan Trade Heritage", description: "Hausa has functioned as the primary mercantile language across West and Central Africa from Niger to Cameroon for over seven centuries." }
      ]
    },
    flashcards: [
      { id: "ha-fc-1", front: "Sannu", phonetic: "SAHN-noo", back: "Hello / Greetings / Well done", category: "Greetings", example: "Sannu abokina!" },
      { id: "ha-fc-2", front: "Yaya kake?", phonetic: "YAH-yah KAH-keh", back: "How are you? (To a male)", category: "Greetings", example: "Sannu Aminu, yaya kake?" },
      { id: "ha-fc-3", front: "Nagode", phonetic: "nah-GOH-day", back: "Thank you", category: "Courtesy", example: "Nagode kwarai da gaske." },
      { id: "ha-fc-4", front: "Lafiya lau", phonetic: "lah-FEE-yah low", back: "Fine / Very well / Peace", category: "Basics", example: "Ina lafiya lau, alhamdulillah." },
      { id: "ha-fc-5", front: "Sai an jima", phonetic: "sigh ahn JEE-mah", back: "See you later / Goodbye", category: "Farewell", example: "To, sai an jima!" }
    ],
    units: hausaAllUnits
  }
};

/**
 * Merges a base language definition with the editable language list and course JSON.
 * Preserves full curriculum banks while applying edits or newly added units, lessons,
 * questions, flashcards, and culture vault items made in the in-app editors.
 */
export function mergeLanguageWithCmsData(baseLang, metaOverride = null, cmsDoc = null) {
  if (!baseLang) return null;

  const mergedMeta = {
    ...baseLang,
    ...(metaOverride || {}),
    ...(cmsDoc
      ? {
          name: cmsDoc.title || metaOverride?.name || baseLang.name,
          nativeName: cmsDoc.nativeName || metaOverride?.nativeName || baseLang.nativeName,
          flag: cmsDoc.flag || metaOverride?.flag || baseLang.flag,
          greeting: cmsDoc.greeting || metaOverride?.greeting || baseLang.greeting,
          motto: cmsDoc.motto || metaOverride?.motto || baseLang.motto,
          description: cmsDoc.description || metaOverride?.description || baseLang.description
        }
      : {})
  };

  // 1. Flashcards (CMS list is authoritative when populated, enriched by base card fields)
  let flashcards = [...(baseLang.flashcards || [])];
  const cmsCards = cmsDoc?.customFlashcards || [];
  if (cmsCards.length > 0) {
    const baseCardMap = new Map(flashcards.map((c) => [c.id, c]));
    flashcards = cmsCards
      .filter((c) => c && (c.front || c.back))
      .map((c, idx) => {
        const baseCard = c.id ? baseCardMap.get(c.id) : null;
        return {
          ...(baseCard || {}),
          ...c,
          id: c.id || `${baseLang.id}-cms-fc-${idx + 1}`
        };
      });
  }

  // 2. Merge Culture Vault
  let cultureVault = baseLang.cultureVault;
  const cmsCv = cmsDoc?.cultureVault;
  if (cmsCv) {
    if (Array.isArray(cultureVault)) {
      const updatedArr = [...cultureVault];
      if (cmsCv.proverbOfDay?.proverb && updatedArr.length > 0) {
        updatedArr[0] = {
          ...updatedArr[0],
          proverb: cmsCv.proverbOfDay.proverb,
          meaning: cmsCv.proverbOfDay.translation || updatedArr[0].meaning,
          context: cmsCv.proverbOfDay.context || updatedArr[0].context
        };
      }
      cultureVault = updatedArr;
    } else if (cultureVault && typeof cultureVault === 'object') {
      cultureVault = {
        ...cultureVault,
        proverbOfDay: cmsCv.proverbOfDay?.proverb
          ? { ...cultureVault.proverbOfDay, ...cmsCv.proverbOfDay }
          : cultureVault.proverbOfDay,
        cultureTips:
          Array.isArray(cmsCv.cultureTips) && cmsCv.cultureTips.length > 0
            ? cmsCv.cultureTips
            : cultureVault.cultureTips || [],
        slangs:
          Array.isArray(cmsCv.slangs) && cmsCv.slangs.length > 0
            ? cmsCv.slangs
            : cultureVault.slangs || []
      };
    }
  }

  // 3. Units, Lessons, and Questions (CMS list is authoritative when populated)
  let units = [...(baseLang.units || [])];
  const cmsUnits = cmsDoc?.customUnits || [];
  if (cmsUnits.length > 0) {
    const baseUnitMap = new Map(units.map((u) => [u.id || u.unitId, u]));
    units = cmsUnits
      .filter(Boolean)
      .map((cu, uIdx) => {
        const uKey = cu.id || cu.unitId || `${baseLang.id}-cms-unit-${uIdx + 1}`;
        const existingUnit = baseUnitMap.get(uKey) || {};
        const baseLessonMap = new Map((existingUnit.lessons || []).map((l) => [l.id, l]));

        const lessons = (cu.lessons || [])
          .filter(Boolean)
          .map((cl, lIdx) => {
            const lKey = cl.id || `${uKey}-l-${lIdx + 1}`;
            const existingLesson = baseLessonMap.get(lKey) || {};
            const baseQMap = new Map((existingLesson.questions || []).map((q) => [q.id, q]));

            const questions = (cl.questions || [])
              .filter(Boolean)
              .map((cq, qIdx) => {
                const qKey = cq.id || `${lKey}-q-${qIdx + 1}`;
                const origQ = baseQMap.get(qKey) || {};
                return {
                  ...origQ,
                  ...cq,
                  id: qKey,
                  options:
                    Array.isArray(cq.options) && cq.options.length > 0
                      ? cq.options
                      : origQ.options || [],
                  tokens:
                    Array.isArray(cq.tokens) && cq.tokens.length > 0
                      ? cq.tokens
                      : origQ.tokens || [],
                  correctTokens:
                    Array.isArray(cq.correctTokens) && cq.correctTokens.length > 0
                      ? cq.correctTokens
                      : origQ.correctTokens || [],
                  pairs:
                    Array.isArray(cq.pairs) && cq.pairs.length > 0
                      ? cq.pairs
                      : origQ.pairs || []
                };
              });

            return {
              ...existingLesson,
              ...cl,
              id: lKey,
              title: cl.title || existingLesson.title,
              description: cl.description ?? existingLesson.description,
              xp: cl.xp ?? existingLesson.xp ?? 20,
              questions
            };
          });

        return {
          ...existingUnit,
          ...cu,
          id: uKey,
          unitId: uKey,
          title: cu.title || existingUnit.title,
          subtitle: cu.subtitle ?? existingUnit.subtitle,
          level: cu.level || existingUnit.level,
          icon: cu.icon || existingUnit.icon,
          color: cu.color || existingUnit.color,
          lessons
        };
      });
  }

  return {
    ...mergedMeta,
    flashcards,
    cultureVault,
    units
  };
}

const metaById = Object.fromEntries(
  (languagesMetaCms?.languages || []).map((item) => [item.id, item])
);

export const LANGUAGES = Object.fromEntries(
  Object.entries(RAW_LANGUAGES).map(([id, baseLang]) => [
    id,
    mergeLanguageWithCmsData(baseLang, metaById[id], CMS_CURRICULA[id])
  ])
);

export const LEADERBOARD_DATA = leaderboardCms?.entries || [
  { rank: 1, name: "Sofia Rodriguez", avatar: "💃", xp: 1940, streak: 26, language: "Spanish", tier: "Diamond" },
  { rank: 2, name: "Lucas Silva", avatar: "⚽", xp: 1780, streak: 22, language: "Portuguese", tier: "Diamond" },
  { rank: 3, name: "Chinedu Okafor", avatar: "🦅", xp: 1650, streak: 19, language: "Naija Pidgin", tier: "Diamond" },
  { rank: 4, name: "Astrid Lindgren", avatar: "🇸🇪", xp: 1510, streak: 17, language: "Swedish", tier: "Gold" },
  { rank: 5, name: "Kenji Sato", avatar: "🌸", xp: 1450, streak: 16, language: "Japanese", tier: "Gold" },
  { rank: 6, name: "Folashade Adeleke", avatar: "👑", xp: 1390, streak: 14, language: "Yoruba", tier: "Gold" },
  { rank: 7, name: "Matti Virtanen", avatar: "❄️", xp: 1310, streak: 13, language: "Finnish", tier: "Gold" },
  { rank: 8, name: "Ibrahim Danladi", avatar: "🌍", xp: 1240, streak: 12, language: "Hausa", tier: "Gold" },
  { rank: 9, name: "Ngozi Achebe", avatar: "🦁", xp: 1190, streak: 11, language: "Igbo", tier: "Silver" },
  { rank: 10, name: "Claire Dupont", avatar: "🥐", xp: 1120, streak: 10, language: "French", tier: "Silver" },
  { rank: 11, name: "Maximilian Weber", avatar: "🥨", xp: 1040, streak: 9, language: "German", tier: "Silver" },
  { rank: 12, name: "Li Wei", avatar: "🐉", xp: 950, streak: 8, language: "Mandarin Chinese", tier: "Silver" }
];


