export interface AsmaName {
  id: number;
  arabic: string;
  transliteration: string;
  translation: string;
  meaning: string;
  category: 'mercy' | 'majesty' | 'wisdom' | 'power' | 'light';
  x: number;
  y: number;
}

export interface ConstellationGroup {
  id: 'mercy' | 'majesty' | 'wisdom' | 'power' | 'light' | 'all';
  name: string;
  arabicTitle: string;
  description: string;
  color: string;
  glowColor: string;
  bgGradient: string;
  shapeDescription: string;
}

export const CONSTELLATIONS: ConstellationGroup[] = [
  {
    id: 'mercy',
    name: 'Constellation of Mercy (Ar-Rahmah)',
    arabicTitle: 'الرحمة',
    description: 'The Names embodying boundless grace, gentleness, forgiveness, and unconditional love.',
    color: '#2dd4bf', // Teal
    glowColor: 'rgba(45, 212, 191, 0.4)',
    bgGradient: 'from-teal-950/40 via-slate-950 to-teal-950/10',
    shapeDescription: 'Crescent Moon'
  },
  {
    id: 'majesty',
    name: 'Constellation of Majesty (Al-Jalal)',
    arabicTitle: 'الجلال',
    description: 'The Names reflecting divine sovereignty, grandeur, justice, and absolute authority.',
    color: '#818cf8', // Indigo
    glowColor: 'rgba(129, 140, 248, 0.4)',
    bgGradient: 'from-indigo-950/40 via-slate-950 to-indigo-950/10',
    shapeDescription: 'Eight-Pointed Rub el Hizb Star'
  },
  {
    id: 'wisdom',
    name: 'Constellation of Wisdom & Knowledge (Al-Hikmah)',
    arabicTitle: 'الحكمة',
    description: 'The Names representing all-encompassing knowledge, sight, hearing, and deep cosmic wisdom.',
    color: '#34d399', // Emerald Green
    glowColor: 'rgba(52, 211, 153, 0.4)',
    bgGradient: 'from-emerald-950/40 via-slate-950 to-emerald-950/10',
    shapeDescription: 'Spiral Galaxy'
  },
  {
    id: 'power',
    name: 'Constellation of Power & Sustenance (Al-Qudrah)',
    arabicTitle: 'القدرة',
    description: 'The Names showing infinite strength, creation, life-giving power, and eternal sustenance.',
    color: '#fbbf24', // Amber/Gold
    glowColor: 'rgba(251, 191, 36, 0.4)',
    bgGradient: 'from-amber-950/40 via-slate-950 to-amber-950/10',
    shapeDescription: 'Pointed Onion Dome (Mihrab)'
  },
  {
    id: 'light',
    name: 'Constellation of Light & Beauty (An-Noor)',
    arabicTitle: 'النور',
    description: 'The Names reflecting luminous guidance, first and last existence, and absolute beauty.',
    color: '#f472b6', // Rose Pink
    glowColor: 'rgba(244, 114, 182, 0.4)',
    bgGradient: 'from-rose-950/40 via-slate-950 to-rose-950/10',
    shapeDescription: 'Six-Petaled Meditative Lotus'
  },
  {
    id: 'all',
    name: 'Grand Universe (All 99 Names)',
    arabicTitle: 'الكون',
    description: 'The complete celestial tapestry connecting all 99 beautiful Names of Allah in a single illuminated galaxy.',
    color: '#38bdf8', // Cosmic Cyan/Blue
    glowColor: 'rgba(56, 189, 248, 0.4)',
    bgGradient: 'from-sky-950/40 via-slate-950 to-sky-950/10',
    shapeDescription: 'Unified Cosmos'
  }
];

const RAW_NAMES: Omit<AsmaName, 'x' | 'y'>[] = [
  // --- MERCY (20 Names) ---
  {
    id: 1,
    arabic: "الرَّحْمَنُ",
    transliteration: "Ar-Rahman",
    translation: "The Beneficent / Most Merciful",
    meaning: "He who wills goodness and mercy for all His creatures, constantly pouring out endless blessings without exception.",
    category: 'mercy'
  },
  {
    id: 2,
    arabic: "الرَّحِيمُ",
    transliteration: "Ar-Rahim",
    translation: "The Merciful / Especially Merciful",
    meaning: "He who manifests specific, restorative mercy to those who seek Him, guiding them to peace and redemption.",
    category: 'mercy'
  },
  {
    id: 14,
    arabic: "الغَفَّارُ",
    transliteration: "Al-Ghaffar",
    translation: "The All-Forgiving",
    meaning: "The One who forgives sins repeatedly, veiling our flaws and protecting us from the consequences of our mistakes.",
    category: 'mercy'
  },
  {
    id: 16,
    arabic: "الوَهَّابُ",
    transliteration: "Al-Wahhab",
    translation: "The Supreme Bestower",
    meaning: "The One who gives generously and continuously without expecting any return or asking for anything in exchange.",
    category: 'mercy'
  },
  {
    id: 17,
    arabic: "الرَّزَّاقُ",
    transliteration: "Ar-Razzaq",
    translation: "The Provider",
    meaning: "The One who creates all means of nourishment, sustenance, and spiritual guidance for every living soul.",
    category: 'mercy'
  },
  {
    id: 18,
    arabic: "الفَتَّاحُ",
    transliteration: "Al-Fattah",
    translation: "The Opener",
    meaning: "The One who opens closed doors, resolves all difficulties, and unveils the truth of things to our hearts.",
    category: 'mercy'
  },
  {
    id: 21,
    arabic: "البَاسِطُ",
    transliteration: "Al-Basit",
    translation: "The Extender / Expander",
    meaning: "The One who expands hearts with joy, increases provision, and spreads out His mercy to whomsoever He wills.",
    category: 'mercy'
  },
  {
    id: 23,
    arabic: "الرَّافِعُ",
    transliteration: "Ar-Rafi",
    translation: "The Exalter",
    meaning: "The One who raises souls in spiritual station, exalts the humble, and lifts up those who are downcast.",
    category: 'mercy'
  },
  {
    id: 30,
    arabic: "اللَّطِيفُ",
    transliteration: "Al-Latif",
    translation: "The Subtle One / Most Gentle",
    meaning: "The One who is infinitely gentle and subtle, orchestrating beautiful outcomes for us in ways we cannot perceive.",
    category: 'mercy'
  },
  {
    id: 32,
    arabic: "الحَلِيمُ",
    transliteration: "Al-Halim",
    translation: "The Forbearing",
    meaning: "The One who is slow to anger, granting us time to reflect, repent, and correct our path with immense patience.",
    category: 'mercy'
  },
  {
    id: 34,
    arabic: "الغَفُورُ",
    transliteration: "Al-Ghafur",
    translation: "The All-Forgiving / Magnificent in Pardon",
    meaning: "The One who forgives completely, dissolving the heavy burdens of guilt from our souls and restoring our innocence.",
    category: 'mercy'
  },
  {
    id: 35,
    arabic: "الشَّكُورُ",
    transliteration: "Ash-Shakur",
    translation: "The Appreciative / Grateful",
    meaning: "The One who recognizes and rewards even the tiniest good deed with abundant, multi-fold blessings.",
    category: 'mercy'
  },
  {
    id: 42,
    arabic: "الكَرِيمُ",
    transliteration: "Al-Karim",
    translation: "The Most Generous",
    meaning: "The One whose generosity is boundless, giving before being asked, and pardoning with noble grace.",
    category: 'mercy'
  },
  {
    id: 44,
    arabic: "المُجِيبُ",
    transliteration: "Al-Mujib",
    translation: "The Responsive",
    meaning: "The One who hears every silent prayer, answers every call, and responds to the desperate pleas of His servants.",
    category: 'mercy'
  },
  {
    id: 47,
    arabic: "الوَدُودُ",
    transliteration: "Al-Wadud",
    translation: "The Loving One",
    meaning: "The One who is the source of pure love, loving His creation deeply and inspiring love in the hearts of humanity.",
    category: 'mercy'
  },
  {
    id: 79,
    arabic: "البَرُّ",
    transliteration: "Al-Barr",
    translation: "The Source of Goodness",
    meaning: "The One who is ever-kind and beneficial, continuously showering His creation with goodness and gentle ease.",
    category: 'mercy'
  },
  {
    id: 80,
    arabic: "التَّوَّابُ",
    transliteration: "At-Tawwab",
    translation: "The Ever-Relenting",
    meaning: "The One who constantly accepts repentance, turning back to His creation with compassion whenever they turn to Him.",
    category: 'mercy'
  },
  {
    id: 82,
    arabic: "العَفُوُّ",
    transliteration: "Al-Afuww",
    translation: "The Pardoner",
    meaning: "The One who completely erases sins, wiping their record clean from our spiritual history as if they never happened.",
    category: 'mercy'
  },
  {
    id: 83,
    arabic: "الرَّؤُوفُ",
    transliteration: "Ar-Ra'uf",
    translation: "The Compassionate",
    meaning: "The One whose tenderness and pity are limitless, preserving us from hardships and treating us with absolute mercy.",
    category: 'mercy'
  },
  {
    id: 86,
    arabic: "المُقْسِطُ",
    transliteration: "Al-Muqsit",
    translation: "The Equitable / Just",
    meaning: "The One who maintains perfect balance, resolving conflicts with ultimate fairness and defending the oppressed.",
    category: 'mercy'
  },

  // --- MAJESTY (20 Names) ---
  {
    id: 3,
    arabic: "الملِكُ",
    transliteration: "Al-Malik",
    translation: "The Sovereign / Absolute King",
    meaning: "The Supreme Ruler of the cosmos, whose ownership of existence is absolute, eternal, and independent of any helper.",
    category: 'majesty'
  },
  {
    id: 4,
    arabic: "القُدُّوسُ",
    transliteration: "Al-Quddus",
    translation: "The Pure / Sacred",
    meaning: "The One who is completely free from any defect, flaw, or limitation, radiating pure holiness and beauty.",
    category: 'majesty'
  },
  {
    id: 5,
    arabic: "السَّلَامُ",
    transliteration: "As-Salam",
    translation: "The Giver of Peace",
    meaning: "The source of security and tranquility, who heals broken hearts and brings ultimate peace to the troubled.",
    category: 'majesty'
  },
  {
    id: 8,
    arabic: "العَزِيزُ",
    transliteration: "Al-Aziz",
    translation: "The Almighty / Invincible",
    meaning: "The One whose power is absolute and cannot be overcome, yet He acts with perfect wisdom and restraint.",
    category: 'majesty'
  },
  {
    id: 9,
    arabic: "الجَبَّارُ",
    transliteration: "Al-Jabbar",
    translation: "The Compeller / Mender of Hearts",
    meaning: "The One who repairs all broken things, enforces His sublime will, and heals shattered spirits with His power.",
    category: 'majesty'
  },
  {
    id: 10,
    arabic: "المُتَكَبِّرُ",
    transliteration: "Al-Mutakabbir",
    translation: "The Supreme / Majestic",
    meaning: "The One who is uniquely majestic, revealing His greatness in every speck of the universe and transcending all creation.",
    category: 'majesty'
  },
  {
    id: 15,
    arabic: "القَهَّارُ",
    transliteration: "Al-Qahhar",
    translation: "The All-Subduing",
    meaning: "The Master of all, who subdues every force and brings all arrogant tyrants to humility under His command.",
    category: 'majesty'
  },
  {
    id: 22,
    arabic: "الخَافِضُ",
    transliteration: "Al-Khafid",
    translation: "The Reducer / Abaser",
    meaning: "The One who humbles the arrogant, lowers false idols, and diminishes the power of those who do harm.",
    category: 'majesty'
  },
  {
    id: 24,
    arabic: "المُعِزُّ",
    transliteration: "Al-Mu'izz",
    translation: "The Giver of Honor",
    meaning: "The One who crowns with dignity and honor those who walk the path of truth, sincerity, and compassion.",
    category: 'majesty'
  },
  {
    id: 25,
    arabic: "المُذِلُّ",
    transliteration: "Al-Mudhill",
    translation: "The Giver of Dishonor",
    meaning: "The One who humbles and exposes those who persist in oppression, showing the fleeting nature of worldly pride.",
    category: 'majesty'
  },
  {
    id: 28,
    arabic: "الحَكَمُ",
    transliteration: "Al-Hakam",
    translation: "The Judge",
    meaning: "The ultimate Arbiter of all affairs, whose decrees are final, absolute, and guided by eternal wisdom.",
    category: 'majesty'
  },
  {
    id: 29,
    arabic: "العَدْلُ",
    transliteration: "Al-Adl",
    translation: "The Utterly Just",
    meaning: "The One who is the essence of absolute justice, dispensing equity to all beings without an atom of bias.",
    category: 'majesty'
  },
  {
    id: 33,
    arabic: "العَظِيمُ",
    transliteration: "Al-Azim",
    translation: "The Magnificent / Infinite",
    meaning: "The One whose magnitude and glory transcend the limits of human comprehension, space, and time.",
    category: 'majesty'
  },
  {
    id: 36,
    arabic: "العَلِيُّ",
    transliteration: "Al-Ali",
    translation: "The Sublimely Exalted",
    meaning: "The One who is higher than any concept or station, elevated far above any likeness or comparison.",
    category: 'majesty'
  },
  {
    id: 37,
    arabic: "الكَبِيرُ",
    transliteration: "Al-Kabir",
    translation: "The Greatest",
    meaning: "The One whose grandeur is infinite, making everything else in existence look incomparably small.",
    category: 'majesty'
  },
  {
    id: 41,
    arabic: "الجَلِيلُ",
    transliteration: "Al-Jalil",
    translation: "The Majestic",
    meaning: "The One who is attributed with sublime majesty and greatness, commanding reverence from all of creation.",
    category: 'majesty'
  },
  {
    id: 48,
    arabic: "المَجِيدُ",
    transliteration: "Al-Majid",
    translation: "The Most Glorious",
    meaning: "The One whose nobility and majesty are perfect, radiating endless honor, beauty, and kindness.",
    category: 'majesty'
  },
  {
    id: 58,
    arabic: "المُبْدِئُ",
    transliteration: "Al-Mubdi",
    translation: "The Originator",
    meaning: "The One who initiates existence from absolute nothingness, drawing the cosmos out of the void of non-being.",
    category: 'majesty'
  },
  {
    id: 59,
    arabic: "المُعِيدُ",
    transliteration: "Al-Mu'id",
    translation: "The Restorer",
    meaning: "The One who recreates and restores all things, returning them to life and wholeness after they have faded.",
    category: 'majesty'
  },
  {
    id: 81,
    arabic: "المُنْتَقِمُ",
    transliteration: "Al-Muntaqim",
    translation: "The Avenger",
    meaning: "The One who punishes systemic injustice and tyranny, defending the weak when all human laws fail.",
    category: 'majesty'
  },

  // --- WISDOM (19 Names) ---
  {
    id: 6,
    arabic: "المُؤْمِنُ",
    transliteration: "Al-Mu'min",
    translation: "The Giver of Faith / Security",
    meaning: "The One who inspires faith in our hearts and secures us from all fear, providing safe sanctuary for the soul.",
    category: 'wisdom'
  },
  {
    id: 7,
    arabic: "المُهَيْمِنُ",
    transliteration: "Al-Muhaymin",
    translation: "The Guardian / Preserver",
    meaning: "The One who watches over His entire creation, safeguarding our lives, intentions, and spiritual progress.",
    category: 'wisdom'
  },
  {
    id: 19,
    arabic: "العَلِيمُ",
    transliteration: "Al-Alim",
    translation: "The All-Knowing",
    meaning: "The One whose knowledge encompasses everything — the outer universe, the past, the future, and the silent whispers of our hearts.",
    category: 'wisdom'
  },
  {
    id: 26,
    arabic: "السَّمِيعُ",
    transliteration: "As-Sami",
    translation: "The All-Hearing",
    meaning: "The One who hears all sounds, all languages, and the silent, unspoken yearnings of the heart.",
    category: 'wisdom'
  },
  {
    id: 27,
    arabic: "البَصِيرُ",
    transliteration: "Al-Baseer",
    translation: "The All-Seeing",
    meaning: "The One who sees all things — even a black ant on a dark stone in the pitch black of night.",
    category: 'wisdom'
  },
  {
    id: 31,
    arabic: "الخَبِيرُ",
    transliteration: "Al-Khabir",
    translation: "The All-Aware",
    meaning: "The One who knows the inner reality of all things, understanding the deepest motives and secrets behind every action.",
    category: 'wisdom'
  },
  {
    id: 38,
    arabic: "الحَفِيظُ",
    transliteration: "Al-Hafiz",
    translation: "The Preserver",
    meaning: "The One who guards and protects the heavens, the earth, and the delicate balance of our physical and spiritual lives.",
    category: 'wisdom'
  },
  {
    id: 39,
    arabic: "المُقِيتُ",
    transliteration: "Al-Muqit",
    translation: "The Nourisher",
    meaning: "The One who provides mental, physical, and spiritual sustenance, giving exactly what is needed to thrive.",
    category: 'wisdom'
  },
  {
    id: 40,
    arabic: "الحَسِيبُ",
    transliteration: "Al-Hasib",
    translation: "The Reckoner",
    meaning: "The One who is sufficient for us as a protector, and who keeps a flawless account of all actions and intentions.",
    category: 'wisdom'
  },
  {
    id: 43,
    arabic: "الرَّقِيبُ",
    transliteration: "Ar-Raqib",
    translation: "The Watchful",
    meaning: "The One who never sleeps, watching over us with infinite tenderness and keeping us safe in every moment.",
    category: 'wisdom'
  },
  {
    id: 45,
    arabic: "الوَاسِعُ",
    transliteration: "Al-Wasi",
    translation: "The All-Encompassing",
    meaning: "The One whose capacity, mercy, and knowledge are infinite, holding all of existence in His absolute embrace.",
    category: 'wisdom'
  },
  {
    id: 46,
    arabic: "الحَكِيمُ",
    transliteration: "Al-Hakim",
    translation: "The All-Wise",
    meaning: "The One who acts with perfect wisdom, ensuring that everything in our lives happens for a beautiful ultimate purpose.",
    category: 'wisdom'
  },
  {
    id: 50,
    arabic: "الشَّهِيدُ",
    transliteration: "Ash-Shahid",
    translation: "The Witness",
    meaning: "The One from whom nothing is hidden, witnessing every deed, every truth, and the sincerity of our faith.",
    category: 'wisdom'
  },
  {
    id: 51,
    arabic: "الحَقُّ",
    transliteration: "Al-Haqq",
    translation: "The Truth / Reality",
    meaning: "The One who is the only true, unshakeable reality, making all illusions fade and illuminating the absolute truth.",
    category: 'wisdom'
  },
  {
    id: 52,
    arabic: "الوَكِيلُ",
    transliteration: "Al-Wakil",
    translation: "The Trustee",
    meaning: "The supreme Trustee, on whom we can completely rely for all our affairs, surrender our anxieties, and find peace.",
    category: 'wisdom'
  },
  {
    id: 55,
    arabic: "الوَلِيُّ",
    transliteration: "Al-Wali",
    translation: "The Protecting Friend",
    meaning: "The close, loving Guardian who supports us in our struggles, guides us out of darkness, and never abandons us.",
    category: 'wisdom'
  },
  {
    id: 56,
    arabic: "الحَمِيدُ",
    transliteration: "Al-Hamid",
    translation: "The All-Praiseworthy",
    meaning: "The One who is worthy of all gratitude and praise, whose intrinsic beauty and mercy evoke spontaneous adoration.",
    category: 'wisdom'
  },
  {
    id: 57,
    arabic: "المُحْصِي",
    transliteration: "Al-Muhsi",
    translation: "The Appraiser / Enumerator",
    meaning: "The One who counts and knows the precise number of all things, down to the last breath and grain of sand.",
    category: 'wisdom'
  },
  {
    id: 64,
    arabic: "الوَاجِدُ",
    transliteration: "Al-Wajid",
    translation: "The Finder / Resourceful",
    meaning: "The One who lacks nothing and finds everything He wills, ever-present and rich in resources.",
    category: 'wisdom'
  },

  // --- POWER (20 Names) ---
  {
    id: 11,
    arabic: "الخَالِقُ",
    transliteration: "Al-Khaliq",
    translation: "The Creator",
    meaning: "The One who designs and creates everything in existence from absolute nothingness, establishing its destiny.",
    category: 'power'
  },
  {
    id: 12,
    arabic: "البَارِئُ",
    transliteration: "Al-Bari",
    translation: "The Maker / Purifier",
    meaning: "The One who brings things into physical reality with flawless proportion, ordering cells and galaxies with absolute harmony.",
    category: 'power'
  },
  {
    id: 13,
    arabic: "المُصَوِّرُ",
    transliteration: "Al-Musawwir",
    translation: "The Fashioner of Forms",
    meaning: "The One who paints every face, every leaf, and every celestial nebula, giving each creature its unique, beautiful form.",
    category: 'power'
  },
  {
    id: 20,
    arabic: "القَابِضُ",
    transliteration: "Al-Qabid",
    translation: "The Withholder / Restrainer",
    meaning: "The One who contracts our lives or resources to teach us humility, patience, and absolute reliance on Him.",
    category: 'power'
  },
  {
    id: 49,
    arabic: "البَاعِثُ",
    transliteration: "Al-Ba'ith",
    translation: "The Awakener / Resurrector",
    meaning: "The One who wakes up sleeping souls, revives dead hearts, and will raise us all to eternal life.",
    category: 'power'
  },
  {
    id: 53,
    arabic: "القَوِيُّ",
    transliteration: "Al-Qawiyy",
    translation: "The All-Strong",
    meaning: "The One who possesses ultimate, inexhaustible power, completely untouched by fatigue, age, or weakness.",
    category: 'power'
  },
  {
    id: 54,
    arabic: "المَتِينُ",
    transliteration: "Al-Matin",
    translation: "The Firm One",
    meaning: "The One who is completely stable and unshakeable, providing a solid foundation of refuge and support.",
    category: 'power'
  },
  {
    id: 60,
    arabic: "المُحْيِي",
    transliteration: "Al-Muhyi",
    translation: "The Giver of Life",
    meaning: "The One who breathes life into dry clay, animates the body, and brings dead soil back to vibrant bloom.",
    category: 'power'
  },
  {
    id: 61,
    arabic: "المُمِيتُ",
    transliteration: "Al-Mumit",
    translation: "The Bringer of Death",
    meaning: "The One who takes life away at the appointed hour, reminding us of our fragile, temporary journey in this world.",
    category: 'power'
  },
  {
    id: 62,
    arabic: "الحَيُّ",
    transliteration: "Al-Hayy",
    translation: "The Ever-Living",
    meaning: "The One who has eternal, self-existing life, never subject to sleep, decay, death, or non-existence.",
    category: 'power'
  },
  {
    id: 63,
    arabic: "القَيُّومُ",
    transliteration: "Al-Qayyum",
    translation: "The Self-Sustaining",
    meaning: "The One who sustains Himself and the entire cosmos, keeping the stars in orbit and all living beings alive.",
    category: 'power'
  },
  {
    id: 65,
    arabic: "المَاجِدُ",
    transliteration: "Al-Majid",
    translation: "The Noble / Illustrious",
    meaning: "The One whose nobility and magnanimity are grand, offering generous assistance to all who turn to Him.",
    category: 'power'
  },
  {
    id: 66,
    arabic: "الوَاحِدُ",
    transliteration: "Al-Wahid",
    translation: "The Unique / Indivisible",
    meaning: "The One who is singular in His essence and attributes, unifying the diversity of the universe into one coherent design.",
    category: 'power'
  },
  {
    id: 67,
    arabic: "الأَحَدُ",
    transliteration: "Al-Ahad",
    translation: "The Only One",
    meaning: "The One and Only, absolute, supreme, and completely incomparable to anything in creation.",
    category: 'power'
  },
  {
    id: 68,
    arabic: "الصَّمَدُ",
    transliteration: "As-Samad",
    translation: "The Self-Sufficient / Eternal Refuge",
    meaning: "The One whom everyone needs and who needs no one, the solid bedrock of security to whom we direct our prayers.",
    category: 'power'
  },
  {
    id: 69,
    arabic: "القَادِرُ",
    transliteration: "Al-Qadir",
    translation: "The Capable / Determiner",
    meaning: "The One who holds the power to do anything He wills, executing His decrees with absolute ease.",
    category: 'power'
  },
  {
    id: 70,
    arabic: "المُقْتَدِرُ",
    transliteration: "Al-Muqtadir",
    translation: "The Omnipotent",
    meaning: "The One whose supreme power is actively manifest, orchestrating all events in the universe according to His perfect plan.",
    category: 'power'
  },
  {
    id: 71,
    arabic: "المُقَدِّمُ",
    transliteration: "Al-Muqaddim",
    translation: "The Promoter",
    meaning: "The One who brings things forward, accelerating our progress and placing opportunities in our path.",
    category: 'power'
  },
  {
    id: 72,
    arabic: "المُؤَخِّرُ",
    transliteration: "Al-Mu'akhkhir",
    translation: "The Delayer",
    meaning: "The One who holds things back to protect us, delaying answers or events until the absolute perfect time.",
    category: 'power'
  },
  {
    id: 84,
    arabic: "مَالِكُ المُلْكِ",
    transliteration: "Malik-ul-Mulk",
    translation: "The Owner of All Sovereignty",
    meaning: "The absolute Lord of all kingdoms, who grants power to whomsoever He wills and takes it away as He pleases.",
    category: 'power'
  },

  // --- LIGHT (20 Names) ---
  {
    id: 73,
    arabic: "الأَوَّلُ",
    transliteration: "Al-Awwal",
    translation: "The First",
    meaning: "The One who existed before anything else was created, having no beginning and initiating all of time.",
    category: 'light'
  },
  {
    id: 74,
    arabic: "الآخِرُ",
    transliteration: "Al-Akhir",
    translation: "The Last",
    meaning: "The One who remains after all of physical creation fades away, having no end and being our ultimate destination.",
    category: 'light'
  },
  {
    id: 75,
    arabic: "الظَّاهِرُ",
    transliteration: "Az-Zahir",
    translation: "The Manifest",
    meaning: "The One who is clearly visible through the signs of His magnificent creation, the laws of physics, and the beauty of nature.",
    category: 'light'
  },
  {
    id: 76,
    arabic: "البَاطِنُ",
    transliteration: "Al-Batin",
    translation: "The Hidden",
    meaning: "The One who is hidden from physical sight, yet intimately closer to us than our jugular vein, felt deeply in silence.",
    category: 'light'
  },
  {
    id: 77,
    arabic: "الوَالِي",
    transliteration: "Al-Wali",
    translation: "The Governor / Patron",
    meaning: "The supreme Director who governs all events, supporting the universe and directing it towards its spiritual climax.",
    category: 'light'
  },
  {
    id: 78,
    arabic: "المُتَعَالِي",
    transliteration: "Al-Muta'ali",
    translation: "The Self-Exalted",
    meaning: "The One who is infinitely elevated above any human defect, doubt, or limitation, pure and majestic.",
    category: 'light'
  },
  {
    id: 85,
    arabic: "ذُو الجَلَالِ وَالإِكْرَامِ",
    transliteration: "Dhul-Jalali wal-Ikram",
    translation: "The Lord of Majesty and Generosity",
    meaning: "The One who holds both ultimate majesty that commands awe, and perfect generosity that invites close intimacy.",
    category: 'light'
  },
  {
    id: 87,
    arabic: "الجَامِعُ",
    transliteration: "Al-Jami",
    translation: "The Gatherer",
    meaning: "The One who gathers all parts together, unifying different hearts, and bringing all souls together for the ultimate Day.",
    category: 'light'
  },
  {
    id: 88,
    arabic: "الغَنِيُّ",
    transliteration: "Al-Ghani",
    translation: "The Self-Sufficient",
    meaning: "The One who is completely rich and self-sufficient, needing nothing from His creation while everything depends on Him.",
    category: 'light'
  },
  {
    id: 89,
    arabic: "المُغْنِي",
    transliteration: "Al-Mughni",
    translation: "The Enricher",
    meaning: "The One who enriches souls with wisdom, contentment, and physical resources, satisfying our deepest needs.",
    category: 'light'
  },
  {
    id: 90,
    arabic: "المَانِعُ",
    transliteration: "Al-Mani",
    translation: "The Preventer / Shield",
    meaning: "The One who blocks harm, shields us from hidden dangers, and denies us certain things out of His ultimate protection.",
    category: 'light'
  },
  {
    id: 91,
    arabic: "الضَّارُّ",
    transliteration: "Ad-Darr",
    translation: "The Distresser",
    meaning: "The One who allows hardship to touch us to wake us up, test our resilience, and draw us closer to Him in humility.",
    category: 'light'
  },
  {
    id: 92,
    arabic: "النَّافِعُ",
    transliteration: "An-Nafi",
    translation: "The Propitious / Benefactor",
    meaning: "The One who is the source of all real benefit, ease, and growth, healing our lives with positive blessings.",
    category: 'light'
  },
  {
    id: 93,
    arabic: "النُّورُ",
    transliteration: "An-Nur",
    translation: "The Light",
    meaning: "The One who is the source of all light, illuminating the heavens, the earth, and guiding blind souls out of darkness.",
    category: 'light'
  },
  {
    id: 94,
    arabic: "الهَادِي",
    transliteration: "Al-Hadi",
    translation: "The Guide",
    meaning: "The One who grants direct, unshakeable guidance to hearts, leading us safely along the straight path to peace.",
    category: 'light'
  },
  {
    id: 95,
    arabic: "البَدِيعُ",
    transliteration: "Al-Badi",
    translation: "The Incomparable Originator",
    meaning: "The One who creates beautiful things out of nothing, with absolutely no model or template, displaying supreme artistry.",
    category: 'light'
  },
  {
    id: 96,
    arabic: "البَاقِي",
    transliteration: "Al-Baqi",
    translation: "The Everlasting",
    meaning: "The One who exists infinitely, completely unaffected by the passage of time, decay, or mortality.",
    category: 'light'
  },
  {
    id: 97,
    arabic: "الوَارِثُ",
    transliteration: "Al-Warith",
    translation: "The Supreme Inheritor",
    meaning: "The One who inherits all possessions and titles after everything in existence fades away, the true owner of all.",
    category: 'light'
  },
  {
    id: 98,
    arabic: "الرَّشِيدُ",
    transliteration: "Ar-Rashid",
    translation: "The Guide to the Right Path",
    meaning: "The One who directs all affairs towards their perfect destination with supreme wisdom and infallible direction.",
    category: 'light'
  },
  {
    id: 99,
    arabic: "الصَّبُورُ",
    transliteration: "As-Sabur",
    translation: "The Patient",
    meaning: "The One who is infinitely patient, never rushing to punish mistakes, allowing us space to return to His grace.",
    category: 'light'
  }
];

export const generateAsmaNames = (): AsmaName[] => {
  const result: AsmaName[] = [];
  const groups: Record<string, typeof RAW_NAMES> = {
    mercy: [],
    majesty: [],
    wisdom: [],
    power: [],
    light: []
  };

  RAW_NAMES.forEach(n => {
    groups[n.category].push(n);
  });

  Object.entries(groups).forEach(([category, list]) => {
    const N = list.length;
    list.forEach((name, i) => {
      let x = 50;
      let y = 50;

      if (category === 'mercy') {
        // Crescent Moon Curve
        const theta = -1.1 + (i / (N - 1)) * 2.2;
        // x moves back in middle to make the crescent hollow
        x = 55 + 28 * Math.sin(theta) - 13 * Math.cos(theta);
        y = 50 + 34 * Math.cos(theta);
      } else if (category === 'majesty') {
        // 8-Pointed Rub el Hizb Star (modulated rose curve)
        const angle = (i / N) * Math.PI * 2;
        const r = 24 + 14 * Math.abs(Math.sin(angle * 4));
        x = 50 + r * Math.sin(angle);
        y = 50 + r * Math.cos(angle);
      } else if (category === 'wisdom') {
        // Spiral Galaxy
        const angle = (i / (N - 1)) * Math.PI * 3.8; // beautiful spiral rotations
        const r = 4 + (i / (N - 1)) * 34;
        x = 50 + r * Math.sin(angle);
        y = 50 + r * Math.cos(angle);
      } else if (category === 'power') {
        // Pointed Islamic Mihrab Onion Dome
        const t = i / (N - 1);
        x = 18 + t * 64; // Horizontal span: 18% to 82%
        // Base height is 78%, curves up and peaks in the middle
        const domeHeight = 35 * Math.sin(t * Math.PI) + 14 * Math.pow(Math.sin(t * Math.PI), 6);
        y = 78 - domeHeight;
      } else if (category === 'light') {
        // 6-Petaled Meditative Lotus (rose curve)
        const angle = (i / N) * Math.PI * 2;
        const r = 20 + 18 * Math.abs(Math.sin(angle * 3));
        x = 50 + r * Math.sin(angle);
        y = 50 + r * Math.cos(angle);
      }

      // Safeguard boundaries to be completely within [5%, 95%]
      x = Math.max(8, Math.min(92, x));
      y = Math.max(8, Math.min(92, y));

      result.push({
        ...name,
        x: parseFloat(x.toFixed(2)),
        y: parseFloat(y.toFixed(2))
      });
    });
  });

  return result;
};

export const ASMA_NAMES = generateAsmaNames();
