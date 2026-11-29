import { z } from "zod";

// ---------------------------------------------------------------------------
// Editable seed values (verify against kicd.ac.ke before shipping)
// ---------------------------------------------------------------------------

export const GRADE_VALUES = [10, 11, 12] as const;
export const GradeSchema = z.union([z.literal(10), z.literal(11), z.literal(12)]);
export type Grade = z.infer<typeof GradeSchema>;

export const PATHWAY_NAMES = [
  "STEM",
  "Social Sciences",
  "Arts and Sports Science",
] as const;
export const PathwayNameSchema = z.enum(PATHWAY_NAMES);
export type PathwayName = z.infer<typeof PathwayNameSchema>;

export const VENUE_TYPES = [
  "classroom",
  "laboratory",
  "computer_lab",
  "workshop",
  "field",
] as const;
export const VenueTypeSchema = z.enum(VENUE_TYPES);
export type VenueType = z.infer<typeof VenueTypeSchema>;

export const DEFAULT_WEEKLY_LESSONS = 40;
export const DEFAULT_LESSONS_PER_DAY = 8;
export const DEFAULT_LESSON_MINUTES = 40;

// ---------------------------------------------------------------------------
// Core model
// ---------------------------------------------------------------------------

export const CohortSchema = z.object({
  grade: GradeSchema,
  year: z.number().int().min(2000).max(2100),
  streams: z.array(z.string().min(1)).min(1),
});
export type Cohort = z.infer<typeof CohortSchema>;

export const PathwaySchema = z.object({
  name: z.string().min(1),
  clusters: z.tuple([z.string().min(1), z.string().min(1)]),
});
export type Pathway = z.infer<typeof PathwaySchema>;

export const SubjectOfferingSchema = z.object({
  id: z.string().min(1),
  learningArea: z.string().min(1),
  shortCode: z.string().min(1),
  pathways: z.array(z.string().min(1)),
  cluster: z.string().min(1).nullable(),
  lessonsPerWeek: z.number().int().positive().default(5),
  requiredVenueType: VenueTypeSchema.default("classroom"),
  doubleLessonPerWeek: z.boolean().default(false),
  isCore: z.boolean().default(false),
  variantOf: z.string().min(1).nullable().default(null),
});
export type SubjectOffering = z.infer<typeof SubjectOfferingSchema>;

export const LearnerSchema = z.object({
  admissionNo: z.string().min(1),
  stream: z.string().min(1),
  pathway: z.string().min(1),
  electiveChoices: z.array(z.string().min(1)).length(3),
  name: z.string().min(1).optional(),
});
export type Learner = z.infer<typeof LearnerSchema>;

export const AggregatedDemandRowSchema = z.object({
  stream: z.string().min(1),
  pathway: z.string().min(1),
  elective1: z.string().min(1),
  elective2: z.string().min(1),
  elective3: z.string().min(1),
  count: z.number().int().positive(),
});
export type AggregatedDemandRow = z.infer<typeof AggregatedDemandRowSchema>;

export const ApprovedCombinationSchema = z.object({
  pathway: z.string().min(1),
  electives: z.array(z.string().min(1)).length(3),
});
export type ApprovedCombination = z.infer<typeof ApprovedCombinationSchema>;

export const BandSchema = z.object({
  name: z.string().min(1),
  streams: z.array(z.string().min(1)).min(1),
});
export type Band = z.infer<typeof BandSchema>;

// ---------------------------------------------------------------------------
// Timetable / scheduling model (used by validator; scheduler built later)
// ---------------------------------------------------------------------------

export const SlotRefSchema = z.object({
  day: z.number().int().min(0),
  period: z.number().int().min(0),
});
export type SlotRef = z.infer<typeof SlotRefSchema>;

export const TeachingGroupSchema = z.object({
  id: z.string().min(1),
  subjectId: z.string().min(1),
  learnerIds: z.array(z.string().min(1)),
  learnerCount: z.number().int().nonnegative().optional(),
  teacherId: z.string().min(1).nullable(),
  venueId: z.string().min(1).nullable(),
  weeklySlots: z.array(SlotRefSchema),
  band: z.string().min(1).optional(),
});
export type TeachingGroup = z.infer<typeof TeachingGroupSchema>;

export const ElectiveColumnSchema = z.object({
  id: z.string().min(1),
  groupIds: z.array(z.string().min(1)),
});
export type ElectiveColumn = z.infer<typeof ElectiveColumnSchema>;

export const SeniorLessonSchema = z.object({
  groupId: z.string().min(1),
  subjectId: z.string().min(1),
  teacherId: z.string().min(1).nullable(),
  venueId: z.string().min(1).nullable(),
  day: z.number().int().min(0),
  period: z.number().int().min(0),
  learnerIds: z.array(z.string().min(1)).optional(),
  learnerCount: z.number().int().nonnegative().optional(),
  band: z.string().min(1).optional(),
});
export type SeniorLesson = z.infer<typeof SeniorLessonSchema>;

export const VenueSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: VenueTypeSchema,
  capacity: z.number().int().positive(),
});
export type Venue = z.infer<typeof VenueSchema>;

export const TeacherSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  maxWeeklyLessons: z.number().int().positive().optional(),
});
export type Teacher = z.infer<typeof TeacherSchema>;

export const SeniorTimetableSchema = z.object({
  cohort: CohortSchema,
  daysPerWeek: z.number().int().positive().default(5),
  periodsPerDay: z.number().int().positive().default(8),
  groups: z.array(TeachingGroupSchema),
  lessons: z.array(SeniorLessonSchema),
  venues: z.array(VenueSchema).default([]),
  teachers: z.array(TeacherSchema).default([]),
  offerings: z.array(SubjectOfferingSchema).default([]),
});
export type SeniorTimetable = z.infer<typeof SeniorTimetableSchema>;

// ---------------------------------------------------------------------------
// Validation result
// ---------------------------------------------------------------------------

export const VALIDATION_ISSUE_CODES = [
  "LEARNER_CLASH",
  "TEACHER_CLASH",
  "VENUE_CLASH",
  "CAPACITY_EXCEEDED",
  "INCOMPLETE_LESSONS",
  "GROUP_SIZE_EXCEEDED",
] as const;
export const ValidationIssueCodeSchema = z.enum(VALIDATION_ISSUE_CODES);
export type ValidationIssueCode = z.infer<typeof ValidationIssueCodeSchema>;

export const ValidationIssueSchema = z.object({
  code: ValidationIssueCodeSchema,
  message: z.string(),
  slot: SlotRefSchema.optional(),
  learnerId: z.string().optional(),
  teacherId: z.string().optional(),
  venueId: z.string().optional(),
  groupIds: z.array(z.string()).optional(),
  subjectId: z.string().optional(),
  expectedLessons: z.number().int().nonnegative().optional(),
  actualLessons: z.number().int().nonnegative().optional(),
});
export type ValidationIssue = z.infer<typeof ValidationIssueSchema>;

export const ValidationResultSchema = z.object({
  valid: z.boolean(),
  issues: z.array(ValidationIssueSchema),
  summary: z.object({
    learnerClashes: z.number().int().nonnegative(),
    teacherClashes: z.number().int().nonnegative(),
    venueClashes: z.number().int().nonnegative(),
    capacityViolations: z.number().int().nonnegative(),
    completenessViolations: z.number().int().nonnegative(),
  }),
});
export type ValidationResult = z.infer<typeof ValidationResultSchema>;
