import type { Pathway, SubjectOffering } from "./schemas";

/**
 * Editable KICD/CBE Senior School seed data.
 *
 * SOURCE: KICD Senior School curriculum designs and Ministry timetabling
 * guidelines, as reported by secondary sources. These values MUST be verified
 * against the official PDFs at https://kicd.ac.ke before shipping. All values
 * are editable data, not hard-coded business rules.
 *
 * Known discrepancy: one secondary source reports "4 compulsory and 6 pathway
 * lessons per week" from the 2024 designs. Guideline text and several design
 * previews indicate 5 lessons per subject with 40 total. Seed uses 5; confirm
 * against the official design for each subject.
 */
export const KICD_SEED_META = {
  source:
    "KICD Senior School curriculum designs and Ministry timetabling guidelines (secondary sources)",
  verifyAt: "https://kicd.ac.ke",
  verified: false,
  note:
    "All values editable. Verify against official PDFs before shipping.",
} as const;

export const DEFAULT_PATHWAYS: Pathway[] = [
  { name: "STEM", clusters: ["STEM Cluster 1", "STEM Cluster 2"] },
  {
    name: "Social Sciences",
    clusters: ["Social Sciences Cluster 1", "Social Sciences Cluster 2"],
  },
  {
    name: "Arts and Sports Science",
    clusters: ["Arts Cluster 1", "Arts Cluster 2"],
  },
];

export const DEFAULT_WEEK_STRUCTURE = {
  lessonsPerWeek: 40,
  daysPerWeek: 5,
  lessonsPerDay: 8,
  lessonMinutes: 40,
  dayStart: "08:20",
  dayEnd: "15:20",
  healthBreakAfterEveryLessons: 2,
  lunchBreakMinutes: 60,
  note:
    "Reported day shape. Seed as editable defaults; confirm against school timetable.",
} as const;

export const DEFAULT_SUBJECT_OFFERINGS: SubjectOffering[] = [
  // Core / compulsory learning areas
  {
    id: "eng",
    learningArea: "English",
    shortCode: "ENG",
    pathways: ["STEM", "Social Sciences", "Arts and Sports Science"],
    cluster: null,
    lessonsPerWeek: 5,
    requiredVenueType: "classroom",
    doubleLessonPerWeek: false,
    isCore: true,
    variantOf: null,
  },
  {
    id: "kis",
    learningArea: "Kiswahili",
    shortCode: "KIS",
    pathways: ["STEM", "Social Sciences", "Arts and Sports Science"],
    cluster: null,
    lessonsPerWeek: 5,
    requiredVenueType: "classroom",
    doubleLessonPerWeek: false,
    isCore: true,
    variantOf: null,
  },
  {
    id: "ksl",
    learningArea: "Kenyan Sign Language",
    shortCode: "KSL",
    pathways: ["STEM", "Social Sciences", "Arts and Sports Science"],
    cluster: null,
    lessonsPerWeek: 5,
    requiredVenueType: "classroom",
    doubleLessonPerWeek: false,
    isCore: true,
    variantOf: "kis",
  },
  {
    id: "math-core",
    learningArea: "Core Mathematics",
    shortCode: "MAT-C",
    pathways: ["STEM"],
    cluster: null,
    lessonsPerWeek: 5,
    requiredVenueType: "classroom",
    doubleLessonPerWeek: false,
    isCore: true,
    variantOf: "math",
  },
  {
    id: "math-essential",
    learningArea: "Essential Mathematics",
    shortCode: "MAT-E",
    pathways: ["Social Sciences", "Arts and Sports Science"],
    cluster: null,
    lessonsPerWeek: 5,
    requiredVenueType: "classroom",
    doubleLessonPerWeek: false,
    isCore: true,
    variantOf: "math",
  },
  {
    id: "csl",
    learningArea: "Community Service Learning",
    shortCode: "CSL",
    pathways: ["STEM", "Social Sciences", "Arts and Sports Science"],
    cluster: null,
    lessonsPerWeek: 3,
    requiredVenueType: "classroom",
    doubleLessonPerWeek: false,
    isCore: true,
    variantOf: null,
  },
  {
    id: "pe",
    learningArea: "Physical Education",
    shortCode: "PE",
    pathways: ["STEM", "Social Sciences", "Arts and Sports Science"],
    cluster: null,
    lessonsPerWeek: 3,
    requiredVenueType: "field",
    doubleLessonPerWeek: false,
    isCore: false,
    variantOf: null,
  },
  {
    id: "ict",
    learningArea: "ICT Skills",
    shortCode: "ICT",
    pathways: ["STEM", "Social Sciences", "Arts and Sports Science"],
    cluster: null,
    lessonsPerWeek: 2,
    requiredVenueType: "computer_lab",
    doubleLessonPerWeek: false,
    isCore: false,
    variantOf: null,
  },
  {
    id: "pastoral",
    learningArea: "Pastoral / Religious Instruction Programme",
    shortCode: "PRI",
    pathways: ["STEM", "Social Sciences", "Arts and Sports Science"],
    cluster: null,
    lessonsPerWeek: 1,
    requiredVenueType: "classroom",
    doubleLessonPerWeek: false,
    isCore: false,
    variantOf: null,
  },
  {
    id: "lps",
    learningArea: "Learner Personal or Group Study",
    shortCode: "LPS",
    pathways: ["STEM", "Social Sciences", "Arts and Sports Science"],
    cluster: null,
    lessonsPerWeek: 1,
    requiredVenueType: "classroom",
    doubleLessonPerWeek: false,
    isCore: false,
    variantOf: null,
  },

  // STEM Cluster 1
  { id: "phy", learningArea: "Physics", shortCode: "PHY", pathways: ["STEM"], cluster: "STEM Cluster 1", lessonsPerWeek: 5, requiredVenueType: "laboratory", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "chem", learningArea: "Chemistry", shortCode: "CHEM", pathways: ["STEM"], cluster: "STEM Cluster 1", lessonsPerWeek: 5, requiredVenueType: "laboratory", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "bio", learningArea: "Biology", shortCode: "BIO", pathways: ["STEM"], cluster: "STEM Cluster 1", lessonsPerWeek: 5, requiredVenueType: "laboratory", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "gen-sci", learningArea: "General Science", shortCode: "GSC", pathways: ["STEM"], cluster: "STEM Cluster 1", lessonsPerWeek: 5, requiredVenueType: "laboratory", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "applied-math", learningArea: "Applied / Pure Mathematics", shortCode: "APM", pathways: ["STEM"], cluster: "STEM Cluster 1", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: true, isCore: false, variantOf: null },

  // STEM Cluster 2
  { id: "cs", learningArea: "Computer Studies", shortCode: "CS", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "computer_lab", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "agri", learningArea: "Agriculture", shortCode: "AGR", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "field", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "home-sci", learningArea: "Home Science", shortCode: "HSC", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "drawing-design", learningArea: "Drawing and Design", shortCode: "DND", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "aviation", learningArea: "Aviation", shortCode: "AVI", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "building-construction", learningArea: "Building and Construction", shortCode: "BDC", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "electrical", learningArea: "Electrical", shortCode: "ELE", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "metal", learningArea: "Metal", shortCode: "MET", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "power-mechanics", learningArea: "Power Mechanics", shortCode: "PME", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "wood-tech", learningArea: "Wood Technology", shortCode: "WDT", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "media-tech", learningArea: "Media Technology", shortCode: "MDT", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "computer_lab", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "marine-fisheries", learningArea: "Marine and Fisheries", shortCode: "MRF", pathways: ["STEM"], cluster: "STEM Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },

  // Social Sciences Cluster 1
  { id: "hist-cit", learningArea: "History and Citizenship", shortCode: "HIS", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 1", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "geo", learningArea: "Geography", shortCode: "GEO", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 1", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "bus", learningArea: "Business Studies", shortCode: "BUS", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 1", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "cre", learningArea: "Advanced CRE", shortCode: "CRE", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 1", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "ire", learningArea: "Advanced IRE", shortCode: "IRE", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 1", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "hre", learningArea: "Advanced HRE", shortCode: "HRE", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 1", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "lit-eng", learningArea: "Literature in English", shortCode: "LIT", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 1", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "fasihi", learningArea: "Fasihi ya Kiswahili", shortCode: "FAS", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 1", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },

  // Social Sciences Cluster 2
  { id: "fre", learningArea: "French", shortCode: "FRE", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 2", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "ger", learningArea: "German", shortCode: "GER", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 2", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "arb", learningArea: "Arabic", shortCode: "ARB", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 2", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "man", learningArea: "Mandarin", shortCode: "MAN", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 2", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "ind-lang", learningArea: "Indigenous Language", shortCode: "IND", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 2", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "ksl-lang", learningArea: "Kenyan Sign Language (Language)", shortCode: "KSL-L", pathways: ["Social Sciences"], cluster: "Social Sciences Cluster 2", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: false, variantOf: null },

  // Arts and Sports Science Cluster 1
  { id: "sports-rec", learningArea: "Sports and Recreation", shortCode: "SPR", pathways: ["Arts and Sports Science"], cluster: "Arts Cluster 1", lessonsPerWeek: 5, requiredVenueType: "field", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "pe-arts", learningArea: "Physical Education (Arts)", shortCode: "PEA", pathways: ["Arts and Sports Science"], cluster: "Arts Cluster 1", lessonsPerWeek: 5, requiredVenueType: "field", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "sports-coach", learningArea: "Sports Coaching and Officiating", shortCode: "SCO", pathways: ["Arts and Sports Science"], cluster: "Arts Cluster 1", lessonsPerWeek: 5, requiredVenueType: "field", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "sports-mgmt", learningArea: "Sports Management", shortCode: "SPM", pathways: ["Arts and Sports Science"], cluster: "Arts Cluster 1", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: true, isCore: false, variantOf: null },

  // Arts and Sports Science Cluster 2
  { id: "music", learningArea: "Music", shortCode: "MUS", pathways: ["Arts and Sports Science"], cluster: "Arts Cluster 2", lessonsPerWeek: 5, requiredVenueType: "classroom", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "dance", learningArea: "Dance", shortCode: "DAN", pathways: ["Arts and Sports Science"], cluster: "Arts Cluster 2", lessonsPerWeek: 5, requiredVenueType: "field", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "theatre-film", learningArea: "Theatre and Film", shortCode: "THF", pathways: ["Arts and Sports Science"], cluster: "Arts Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "fine-art", learningArea: "Fine Art", shortCode: "ART", pathways: ["Arts and Sports Science"], cluster: "Arts Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "photography", learningArea: "Photography", shortCode: "PHO", pathways: ["Arts and Sports Science"], cluster: "Arts Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
  { id: "crafts", learningArea: "Crafts", shortCode: "CRF", pathways: ["Arts and Sports Science"], cluster: "Arts Cluster 2", lessonsPerWeek: 5, requiredVenueType: "workshop", doubleLessonPerWeek: true, isCore: false, variantOf: null },
];

export const KICD_SENIOR_SEED = {
  meta: KICD_SEED_META,
  pathways: DEFAULT_PATHWAYS,
  week: DEFAULT_WEEK_STRUCTURE,
  offerings: DEFAULT_SUBJECT_OFFERINGS,
} as const;
