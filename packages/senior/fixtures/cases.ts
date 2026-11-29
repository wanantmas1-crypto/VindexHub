import { DEFAULT_SUBJECT_OFFERINGS } from "../src/seed";
import type {
  Learner,
  SeniorLesson,
  SeniorTimetable,
  SubjectOffering,
  TeachingGroup,
  Venue,
} from "../src/schemas";

export type CaseExpectation = {
  feasibleInThreeColumns?: boolean;
  learnerClashes: number;
  teacherClashes: number;
  venueClashes: number;
  capacityViolations?: number;
  completenessViolations?: number;
  notes: string[];
};

export type SeniorCaseFixture = {
  id: string;
  name: string;
  description: string;
  offerings: SubjectOffering[];
  learners: Learner[];
  timetable: SeniorTimetable;
  expected: CaseExpectation;
};

function offeringById(id: string): SubjectOffering {
  const found = DEFAULT_SUBJECT_OFFERINGS.find((o) => o.id === id);
  if (!found) throw new Error(`Unknown offering: ${id}`);
  return found;
}

function baseOfferings(ids: string[]): SubjectOffering[] {
  return ids.map(offeringById);
}

// ---------------------------------------------------------------------------
// Case 1: Single-pathway STEM school
// ---------------------------------------------------------------------------

const case1Learners: Learner[] = [
  ...Array.from({ length: 30 }, (_, i) => ({
    admissionNo: `C1-E-${i + 1}`,
    stream: "East",
    pathway: "STEM",
    electiveChoices: ["phy", "chem", "bio"],
  })),
  ...Array.from({ length: 18 }, (_, i) => ({
    admissionNo: `C1-W-${i + 1}`,
    stream: "West",
    pathway: "STEM",
    electiveChoices: ["phy", "chem", "cs"],
  })),
  ...Array.from({ length: 20 }, (_, i) => ({
    admissionNo: `C1-E-${31 + i}`,
    stream: "East",
    pathway: "STEM",
    electiveChoices: ["bio", "chem", "agri"],
  })),
  ...Array.from({ length: 12 }, (_, i) => ({
    admissionNo: `C1-W-${19 + i}`,
    stream: "West",
    pathway: "STEM",
    electiveChoices: ["phy", "cs", "agri"],
  })),
];

const case1Offerings = baseOfferings([
  "eng", "kis", "math-core", "csl", "pe", "ict", "pastoral", "lps",
  "phy", "chem", "bio", "cs", "agri",
]);

const case1Groups: TeachingGroup[] = [
  { id: "c1-eng", subjectId: "eng", learnerIds: case1Learners.map((l) => l.admissionNo), teacherId: "T-ENG", venueId: "V-CR1", weeklySlots: [] },
  { id: "c1-math", subjectId: "math-core", learnerIds: case1Learners.map((l) => l.admissionNo), teacherId: "T-MAT", venueId: "V-CR1", weeklySlots: [] },
];

const case1Venues: Venue[] = [
  { id: "V-CR1", name: "Classroom 1", type: "classroom", capacity: 80 },
  { id: "V-LAB1", name: "Lab 1", type: "laboratory", capacity: 40 },
  { id: "V-LAB2", name: "Lab 2", type: "laboratory", capacity: 40 },
];

export const case1SinglePathwayStem: SeniorCaseFixture = {
  id: "case-1",
  name: "Single-pathway STEM school",
  description: "2 streams, 80 learners, STEM electives with limited labs. Conflict graph should be checked; if 3-colourable three columns, otherwise report unsatisfied learners and smallest repair.",
  offerings: case1Offerings,
  learners: case1Learners,
  timetable: {
    cohort: { grade: 10, year: 2026, streams: ["East", "West"] },
    daysPerWeek: 5,
    periodsPerDay: 8,
    groups: case1Groups,
    lessons: [],
    venues: case1Venues,
    teachers: [{ id: "T-ENG", name: "English Teacher" }, { id: "T-MAT", name: "Math Teacher" }],
    offerings: case1Offerings,
  },
  expected: {
    feasibleInThreeColumns: false,
    learnerClashes: 0,
    teacherClashes: 0,
    venueClashes: 0,
    notes: [
      "Conflict graph is checked; these combinations are not 3-colourable in three columns.",
      "Engine should report unsatisfied learners and the smallest repair.",
      "Labs are limited to two; scheduler must respect venue capacity.",
    ],
  },
};

// ---------------------------------------------------------------------------
// Case 2: Three streams, mixed pathways
// ---------------------------------------------------------------------------

const case2Learners: Learner[] = [];
for (let i = 0; i < 15; i++) case2Learners.push({ admissionNo: `C2-N-STEM-${i + 1}`, stream: "North", pathway: "STEM", electiveChoices: ["phy", "chem", "cs"] });
for (let i = 0; i < 15; i++) case2Learners.push({ admissionNo: `C2-S-STEM-${i + 1}`, stream: "South", pathway: "STEM", electiveChoices: ["bio", "agri", "chem"] });
for (let i = 0; i < 15; i++) case2Learners.push({ admissionNo: `C2-E-STEM-${i + 1}`, stream: "East", pathway: "STEM", electiveChoices: ["phy", "bio", "agri"] });
for (let i = 0; i < 17; i++) case2Learners.push({ admissionNo: `C2-N-SS-${i + 1}`, stream: "North", pathway: "Social Sciences", electiveChoices: ["bus", "fre", "geo"] });
for (let i = 0; i < 17; i++) case2Learners.push({ admissionNo: `C2-S-SS-${i + 1}`, stream: "South", pathway: "Social Sciences", electiveChoices: ["hist-cit", "lit-eng", "bus"] });
for (let i = 0; i < 16; i++) case2Learners.push({ admissionNo: `C2-E-SS-${i + 1}`, stream: "East", pathway: "Social Sciences", electiveChoices: ["geo", "fre", "lit-eng"] });
for (let i = 0; i < 9; i++) case2Learners.push({ admissionNo: `C2-N-ART-${i + 1}`, stream: "North", pathway: "Arts and Sports Science", electiveChoices: ["sports-rec", "music", "fine-art"] });
for (let i = 0; i < 8; i++) case2Learners.push({ admissionNo: `C2-S-ART-${i + 1}`, stream: "South", pathway: "Arts and Sports Science", electiveChoices: ["sports-coach", "dance", "theatre-film"] });
for (let i = 0; i < 8; i++) case2Learners.push({ admissionNo: `C2-E-ART-${i + 1}`, stream: "East", pathway: "Arts and Sports Science", electiveChoices: ["sports-mgmt", "music", "photography"] });

const case2Offerings = baseOfferings([
  "eng", "kis", "math-core", "math-essential", "csl", "pe", "ict", "pastoral", "lps",
  "phy", "chem", "bio", "cs", "agri",
  "bus", "fre", "geo", "hist-cit", "lit-eng",
  "sports-rec", "music", "fine-art", "sports-coach", "dance", "theatre-film", "sports-mgmt", "photography",
]);

function mkLessons(groupId: string, subjectId: string, teacherId: string, venueId: string, learnerIds: string[], slots: Array<[number, number]>): SeniorLesson[] {
  return slots.map(([day, period]) => ({ groupId, subjectId, teacherId, venueId, day, period, learnerIds }));
}

// Build a small valid partial timetable sample for case 2: no clashes among placed lessons.
const case2MathCoreLearners = case2Learners.filter((l) => l.pathway === "STEM").map((l) => l.admissionNo);
const case2MathEssLearners = case2Learners.filter((l) => l.pathway !== "STEM").map((l) => l.admissionNo);
const case2Groups: TeachingGroup[] = [
  { id: "c2-math-core", subjectId: "math-core", learnerIds: case2MathCoreLearners, teacherId: "T-MC", venueId: "V-C1", weeklySlots: [{ day: 0, period: 0 }, { day: 1, period: 0 }, { day: 2, period: 0 }, { day: 3, period: 0 }, { day: 4, period: 0 }] },
  { id: "c2-math-ess", subjectId: "math-essential", learnerIds: case2MathEssLearners, teacherId: "T-ME", venueId: "V-C2", weeklySlots: [{ day: 0, period: 0 }, { day: 1, period: 0 }, { day: 2, period: 0 }, { day: 3, period: 0 }, { day: 4, period: 0 }] },
];
const case2Lessons: SeniorLesson[] = [
  ...mkLessons("c2-math-core", "math-core", "T-MC", "V-C1", case2MathCoreLearners, [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]),
  ...mkLessons("c2-math-ess", "math-essential", "T-ME", "V-C2", case2MathEssLearners, [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]),
];

export const case2MixedPathways: SeniorCaseFixture = {
  id: "case-2",
  name: "Three streams, mixed pathways",
  description: "North/South/East, 120 learners across STEM, Social Sciences, Arts. Core and Essential Math run in parallel.",
  offerings: case2Offerings,
  learners: case2Learners,
  timetable: {
    cohort: { grade: 10, year: 2026, streams: ["North", "South", "East"] },
    daysPerWeek: 5,
    periodsPerDay: 8,
    groups: case2Groups,
    lessons: case2Lessons,
    venues: [
      { id: "V-C1", name: "Classroom 1", type: "classroom", capacity: 45 },
      { id: "V-C2", name: "Classroom 2", type: "classroom", capacity: 80 },
    ],
    teachers: [{ id: "T-MC", name: "Core Math" }, { id: "T-ME", name: "Essential Math" }],
    offerings: case2Offerings,
  },
  expected: {
    learnerClashes: 0,
    teacherClashes: 0,
    venueClashes: 0,
    notes: [
      "Learner clashes must be zero.",
      "Every group must be within venue capacity.",
      "Teachers must never be double-booked.",
      "Core and Essential Mathematics run as parallel groups.",
    ],
  },
};

// ---------------------------------------------------------------------------
// Case 3: Any three of four - infeasible in three columns
// ---------------------------------------------------------------------------

const case3Learners: Learner[] = [
  { admissionNo: "C3-1", stream: "A", pathway: "STEM", electiveChoices: ["cs", "bus", "fre"] },
  { admissionNo: "C3-2", stream: "A", pathway: "STEM", electiveChoices: ["cs", "bus", "agri"] },
  { admissionNo: "C3-3", stream: "A", pathway: "STEM", electiveChoices: ["cs", "fre", "agri"] },
  { admissionNo: "C3-4", stream: "A", pathway: "STEM", electiveChoices: ["bus", "fre", "agri"] },
];

const case3Offerings = baseOfferings(["eng", "kis", "math-core", "csl", "pe", "ict", "pastoral", "lps", "cs", "agri"]).concat([
  // Include Social Sciences electives for the case as offered subjects.
  offeringById("bus"),
  offeringById("fre"),
]);

export const case3AnyThreeOfFour: SeniorCaseFixture = {
  id: "case-3",
  name: "Any three of four subjects",
  description: "Four subjects, learners may take any three. Complete conflict graph on four nodes cannot fit in three columns.",
  offerings: case3Offerings,
  learners: case3Learners,
  timetable: {
    cohort: { grade: 10, year: 2026, streams: ["A"] },
    daysPerWeek: 5,
    periodsPerDay: 8,
    groups: [],
    lessons: [],
    venues: [],
    teachers: [],
    offerings: case3Offerings,
  },
  expected: {
    feasibleInThreeColumns: false,
    learnerClashes: 0,
    teacherClashes: 0,
    venueClashes: 0,
    notes: [
      "Conflict graph is complete on four nodes (K4) and is not 3-colourable.",
      "Engine must report unsatisfiable in three columns and offer repairs.",
      "Repairs: restrict to approved combinations, use four columns with complement groups, or drop/merge a subject.",
    ],
  },
};

// ---------------------------------------------------------------------------
// Case 4: Scarce venues
// ---------------------------------------------------------------------------

const case4Learners: Learner[] = Array.from({ length: 40 }, (_, i) => ({
  admissionNo: `C4-${i + 1}`,
  stream: "A",
  pathway: "STEM",
  electiveChoices: i < 20 ? ["cs", "phy", "chem"] : ["cs", "bio", "chem"],
}));

const case4Offerings = baseOfferings(["eng", "kis", "math-core", "csl", "pe", "ict", "pastoral", "lps", "cs", "phy", "chem", "bio"]);
const case4Venues: Venue[] = [
  { id: "V-COMP", name: "Computer Lab", type: "computer_lab", capacity: 40 },
  { id: "V-LAB-A", name: "Lab A", type: "laboratory", capacity: 40 },
  { id: "V-LAB-B", name: "Lab B", type: "laboratory", capacity: 40 },
];

// Intentionally create a venue clash to assert validator catches it.
const case4Groups: TeachingGroup[] = [
  { id: "c4-cs", subjectId: "cs", learnerIds: case4Learners.map((l) => l.admissionNo), teacherId: "T-CS", venueId: "V-COMP", weeklySlots: [{ day: 0, period: 0 }] },
  { id: "c4-ict", subjectId: "ict", learnerIds: case4Learners.map((l) => l.admissionNo), teacherId: "T-ICT", venueId: "V-COMP", weeklySlots: [{ day: 0, period: 0 }] },
];
const case4Lessons: SeniorLesson[] = [
  { groupId: "c4-cs", subjectId: "cs", teacherId: "T-CS", venueId: "V-COMP", day: 0, period: 0, learnerIds: case4Learners.map((l) => l.admissionNo) },
  { groupId: "c4-ict", subjectId: "ict", teacherId: "T-ICT", venueId: "V-COMP", day: 0, period: 0, learnerIds: case4Learners.map((l) => l.admissionNo) },
];

export const case4ScarceVenues: SeniorCaseFixture = {
  id: "case-4",
  name: "Scarce venues",
  description: "Computer Studies and ICT share one computer lab; Physics/Chemistry/Biology share two labs. Venue clashes must be detected.",
  offerings: case4Offerings,
  learners: case4Learners,
  timetable: {
    cohort: { grade: 10, year: 2026, streams: ["A"] },
    daysPerWeek: 5,
    periodsPerDay: 8,
    groups: case4Groups,
    lessons: case4Lessons,
    venues: case4Venues,
    teachers: [{ id: "T-CS", name: "CS" }, { id: "T-ICT", name: "ICT" }],
    offerings: case4Offerings,
  },
  expected: {
    learnerClashes: 40,
    teacherClashes: 0,
    venueClashes: 1,
    notes: [
      "Shared computer lab cannot host CS and ICT at same slot.",
      "All 40 learners are double-booked in that slot, so learner clashes are reported per learner.",
      "Validator must report venue clash; scheduler should spread lessons or report NO_VENUE.",
    ],
  },
};

// ---------------------------------------------------------------------------
// Case 5: Grade 10 beside legacy Form 3 and Form 4
// ---------------------------------------------------------------------------

const case5Learners: Learner[] = [
  { admissionNo: "G10-1", stream: "North", pathway: "STEM", electiveChoices: ["phy", "chem", "bio"] },
];
const case5Offerings = baseOfferings(["eng", "kis", "math-core", "csl", "pe", "ict", "pastoral", "lps", "phy", "chem", "bio"]);
const case5Groups: TeachingGroup[] = [
  { id: "g10-math", subjectId: "math-core", learnerIds: ["G10-1"], teacherId: "T-MATH-SHARED", venueId: "V-CR", weeklySlots: [{ day: 0, period: 1 }] },
  { id: "f3-math", subjectId: "math-core", learnerIds: [], learnerCount: 35, teacherId: "T-MATH-SHARED", venueId: "V-CR2", weeklySlots: [{ day: 0, period: 1 }], band: "legacy-form-3" },
];
const case5Lessons: SeniorLesson[] = [
  { groupId: "g10-math", subjectId: "math-core", teacherId: "T-MATH-SHARED", venueId: "V-CR", day: 0, period: 1, learnerIds: ["G10-1"] },
  { groupId: "f3-math", subjectId: "math-core", teacherId: "T-MATH-SHARED", venueId: "V-CR2", day: 0, period: 1, learnerCount: 35, band: "legacy-form-3" },
];

export const case5CrossLevel: SeniorCaseFixture = {
  id: "case-5",
  name: "Grade 10 beside legacy Form 3 and Form 4",
  description: "Shared teachers and venues across levels. Validator must detect cross-level teacher clashes on real clock time.",
  offerings: case5Offerings,
  learners: case5Learners,
  timetable: {
    cohort: { grade: 10, year: 2026, streams: ["North"] },
    daysPerWeek: 5,
    periodsPerDay: 8,
    groups: case5Groups,
    lessons: case5Lessons,
    venues: [
      { id: "V-CR", name: "G10 Classroom", type: "classroom", capacity: 45 },
      { id: "V-CR2", name: "F3 Classroom", type: "classroom", capacity: 45 },
    ],
    teachers: [{ id: "T-MATH-SHARED", name: "Shared Math Teacher" }],
    offerings: case5Offerings,
  },
  expected: {
    learnerClashes: 0,
    teacherClashes: 1,
    venueClashes: 0,
    notes: [
      "Shared teacher cannot teach Grade 10 and Form 3 at same real-clock slot.",
      "Zero teacher/venue clashes across levels are required in a valid timetable.",
    ],
  },
};

// ---------------------------------------------------------------------------
// Case 6: Tight school (fixture describes tightness; timetable is partial)
// ---------------------------------------------------------------------------

const case6Learners: Learner[] = Array.from({ length: 30 }, (_, i) => ({
  admissionNo: `C6-${i + 1}`,
  stream: "A",
  pathway: "STEM",
  electiveChoices: ["phy", "chem", "cs"],
}));
const case6Offerings = baseOfferings(["eng", "kis", "math-core", "csl", "pe", "ict", "pastoral", "lps", "phy", "chem", "cs"]);

export const case6TightSchool: SeniorCaseFixture = {
  id: "case-6",
  name: "Tight school",
  description: "About 95% slot utilization, teachers near 90% load, one double lesson per week for practical subjects. Expect zero unplaced or clear blocking reasons.",
  offerings: case6Offerings,
  learners: case6Learners,
  timetable: {
    cohort: { grade: 10, year: 2026, streams: ["A"] },
    daysPerWeek: 5,
    periodsPerDay: 8,
    groups: [],
    lessons: [],
    venues: [{ id: "V1", name: "Room", type: "classroom", capacity: 30 }],
    teachers: [],
    offerings: case6Offerings,
  },
  expected: {
    learnerClashes: 0,
    teacherClashes: 0,
    venueClashes: 0,
    notes: [
      "Either zero unplaced, or a clear list of what blocks it.",
      "Report quality metrics including learner gaps and morning/afternoon balance.",
    ],
  },
};

// ---------------------------------------------------------------------------
// Case 7: Infeasible by design
// ---------------------------------------------------------------------------

const case7Learners: Learner[] = Array.from({ length: 60 }, (_, i) => ({
  admissionNo: `C7-${i + 1}`,
  stream: "A",
  pathway: "STEM",
  electiveChoices: ["phy", "chem", "bio"],
}));
const case7Offerings = baseOfferings(["eng", "kis", "math-core", "csl", "pe", "ict", "pastoral", "lps", "phy", "chem", "bio"]);
const case7Groups: TeachingGroup[] = [
  {
    id: "c7-phy",
    subjectId: "phy",
    learnerIds: case7Learners.map((l) => l.admissionNo),
    teacherId: "T-PHY",
    venueId: "V-LAB-SMALL",
    weeklySlots: [],
  },
];

export const case7InfeasibleByDesign: SeniorCaseFixture = {
  id: "case-7",
  name: "Infeasible by design",
  description: "Too few teachers/labs. Expect truthful unplaced list with right reasons and zero clashes among what is placed.",
  offerings: case7Offerings,
  learners: case7Learners,
  timetable: {
    cohort: { grade: 10, year: 2026, streams: ["A"] },
    daysPerWeek: 5,
    periodsPerDay: 8,
    groups: case7Groups,
    lessons: [],
    venues: [{ id: "V-LAB-SMALL", name: "Small Lab", type: "laboratory", capacity: 30 }],
    teachers: [{ id: "T-PHY", name: "Physics" }],
    offerings: case7Offerings,
  },
  expected: {
    learnerClashes: 0,
    teacherClashes: 0,
    venueClashes: 0,
    capacityViolations: 1,
    notes: [
      "Group exceeds venue capacity; scheduler should report NO_VENUE/unplaced with reasons.",
      "Zero clashes among what is placed.",
    ],
  },
};

export const ALL_CASES: SeniorCaseFixture[] = [
  case1SinglePathwayStem,
  case2MixedPathways,
  case3AnyThreeOfFour,
  case4ScarceVenues,
  case5CrossLevel,
  case6TightSchool,
  case7InfeasibleByDesign,
];
