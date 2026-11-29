import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { validateSenior, type Learner, type SeniorTimetable, type SubjectOffering } from "../src";

const offerings: SubjectOffering[] = [
  { id: "eng", learningArea: "English", shortCode: "ENG", pathways: ["STEM"], cluster: null, lessonsPerWeek: 1, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: true, variantOf: null },
  { id: "math-core", learningArea: "Core Mathematics", shortCode: "MAT-C", pathways: ["STEM"], cluster: null, lessonsPerWeek: 1, requiredVenueType: "classroom", doubleLessonPerWeek: false, isCore: true, variantOf: "math" },
  { id: "phy", learningArea: "Physics", shortCode: "PHY", pathways: ["STEM"], cluster: "STEM Cluster 1", lessonsPerWeek: 1, requiredVenueType: "laboratory", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "chem", learningArea: "Chemistry", shortCode: "CHEM", pathways: ["STEM"], cluster: "STEM Cluster 1", lessonsPerWeek: 1, requiredVenueType: "laboratory", doubleLessonPerWeek: false, isCore: false, variantOf: null },
  { id: "bio", learningArea: "Biology", shortCode: "BIO", pathways: ["STEM"], cluster: "STEM Cluster 1", lessonsPerWeek: 1, requiredVenueType: "laboratory", doubleLessonPerWeek: false, isCore: false, variantOf: null },
];

function makeLearner(id: string, electives: [string, string, string]): Learner {
  return { admissionNo: id, stream: "A", pathway: "STEM", electiveChoices: electives };
}

describe("validateSenior", () => {
  it("reports learner clashes", () => {
    const learners = [makeLearner("L1", ["phy", "chem", "bio"])];
    const timetable: SeniorTimetable = {
      cohort: { grade: 10, year: 2026, streams: ["A"] },
      daysPerWeek: 5,
      periodsPerDay: 8,
      groups: [
        { id: "g1", subjectId: "phy", learnerIds: ["L1"], teacherId: "T1", venueId: "V1", weeklySlots: [{ day: 0, period: 0 }] },
        { id: "g2", subjectId: "chem", learnerIds: ["L1"], teacherId: "T2", venueId: "V2", weeklySlots: [{ day: 0, period: 0 }] },
      ],
      lessons: [
        { groupId: "g1", subjectId: "phy", teacherId: "T1", venueId: "V1", day: 0, period: 0, learnerIds: ["L1"] },
        { groupId: "g2", subjectId: "chem", teacherId: "T2", venueId: "V2", day: 0, period: 0, learnerIds: ["L1"] },
      ],
      venues: [
        { id: "V1", name: "V1", type: "laboratory", capacity: 40 },
        { id: "V2", name: "V2", type: "laboratory", capacity: 40 },
      ],
      teachers: [{ id: "T1", name: "T1" }, { id: "T2", name: "T2" }],
      offerings,
    };

    const result = validateSenior(timetable, learners);
    expect(result.valid).toBe(false);
    expect(result.summary.learnerClashes).toBe(1);
  });

  it("reports teacher and venue clashes", () => {
    const timetable: SeniorTimetable = {
      cohort: { grade: 10, year: 2026, streams: ["A"] },
      daysPerWeek: 5,
      periodsPerDay: 8,
      groups: [
        { id: "g1", subjectId: "phy", learnerIds: ["L1"], teacherId: "T1", venueId: "V1", weeklySlots: [{ day: 1, period: 1 }] },
        { id: "g2", subjectId: "chem", learnerIds: ["L2"], teacherId: "T1", venueId: "V1", weeklySlots: [{ day: 1, period: 1 }] },
      ],
      lessons: [
        { groupId: "g1", subjectId: "phy", teacherId: "T1", venueId: "V1", day: 1, period: 1, learnerIds: ["L1"] },
        { groupId: "g2", subjectId: "chem", teacherId: "T1", venueId: "V1", day: 1, period: 1, learnerIds: ["L2"] },
      ],
      venues: [{ id: "V1", name: "V1", type: "laboratory", capacity: 40 }],
      teachers: [{ id: "T1", name: "T1" }],
      offerings,
    };

    const result = validateSenior(timetable, [makeLearner("L1", ["phy", "chem", "bio"]), makeLearner("L2", ["phy", "chem", "bio"])]);
    expect(result.summary.teacherClashes).toBe(1);
    expect(result.summary.venueClashes).toBe(1);
  });

  it("reports capacity and group size violations", () => {
    const learners = Array.from({ length: 5 }, (_, i) => makeLearner(`L${i + 1}`, ["phy", "chem", "bio"]));
    const timetable: SeniorTimetable = {
      cohort: { grade: 10, year: 2026, streams: ["A"] },
      daysPerWeek: 5,
      periodsPerDay: 8,
      groups: [
        { id: "g1", subjectId: "phy", learnerIds: learners.map((l) => l.admissionNo), teacherId: "T1", venueId: "V1", weeklySlots: [] },
      ],
      lessons: [],
      venues: [{ id: "V1", name: "Small Lab", type: "laboratory", capacity: 3 }],
      teachers: [{ id: "T1", name: "T1" }],
      offerings,
    };

    const result = validateSenior(timetable, learners, { maxGroupSize: 4 });
    expect(result.summary.capacityViolations).toBe(2);
    expect(result.issues.some((i) => i.code === "CAPACITY_EXCEEDED")).toBe(true);
    expect(result.issues.some((i) => i.code === "GROUP_SIZE_EXCEEDED")).toBe(true);
  });

  it("reports completeness violations", () => {
    const learner = makeLearner("L1", ["phy", "chem", "bio"]);
    const timetable: SeniorTimetable = {
      cohort: { grade: 10, year: 2026, streams: ["A"] },
      daysPerWeek: 5,
      periodsPerDay: 8,
      groups: [
        { id: "g1", subjectId: "eng", learnerIds: ["L1"], teacherId: "T1", venueId: "V1", weeklySlots: [{ day: 0, period: 0 }] },
      ],
      lessons: [
        { groupId: "g1", subjectId: "eng", teacherId: "T1", venueId: "V1", day: 0, period: 0, learnerIds: ["L1"] },
      ],
      venues: [{ id: "V1", name: "V1", type: "classroom", capacity: 40 }],
      teachers: [{ id: "T1", name: "T1" }],
      offerings,
    };

    const result = validateSenior(timetable, [learner]);
    expect(result.summary.completenessViolations).toBeGreaterThan(0);
    expect(result.issues.some((i) => i.code === "INCOMPLETE_LESSONS" && i.subjectId === "math-core")).toBe(true);
  });
});

describe("validateSenior property tests", () => {
  it("returns zero clashes and completeness holds for generated valid timetables", () => {
    const arb = fc.integer({ min: 1, max: 4 }).chain((learnerCount) => {
      const learnersArb = fc.tuple(
        ...Array.from({ length: learnerCount }, (_, i) =>
          fc.constantFrom<[string, string, string]>(
            ["phy", "chem", "bio"],
            ["phy", "chem", "bio"],
          ).map((electives) => makeLearner(`L${i + 1}`, electives)),
        ),
      );
      return learnersArb;
    });

    fc.assert(
      fc.property(arb, (learners) => {
        // Build a clash-free, complete timetable: each subject gets its own slot column per lesson index.
        const subjectIds = ["eng", "math-core", "phy", "chem", "bio"];
        const groups = subjectIds.map((subjectId, idx) => ({
          id: `g-${subjectId}`,
          subjectId,
          learnerIds: learners.map((l) => l.admissionNo),
          teacherId: `T-${subjectId}`,
          venueId: `V-${idx}`,
          weeklySlots: [{ day: 0, period: idx }],
        }));
        const lessons = groups.map((g, idx) => ({
          groupId: g.id,
          subjectId: g.subjectId,
          teacherId: g.teacherId,
          venueId: g.venueId,
          day: 0,
          period: idx,
          learnerIds: g.learnerIds,
        }));
        const timetable: SeniorTimetable = {
          cohort: { grade: 10, year: 2026, streams: ["A"] },
          daysPerWeek: 5,
          periodsPerDay: 8,
          groups,
          lessons,
          venues: groups.map((g, idx) => ({ id: `V-${idx}`, name: `V-${idx}`, type: "classroom" as const, capacity: 50 })),
          teachers: groups.map((g) => ({ id: g.teacherId!, name: g.teacherId! })),
          offerings,
        };

        const result = validateSenior(timetable, learners);
        expect(result.summary.learnerClashes).toBe(0);
        expect(result.summary.teacherClashes).toBe(0);
        expect(result.summary.venueClashes).toBe(0);
        expect(result.summary.completenessViolations).toBe(0);
        expect(result.valid).toBe(true);

        // placed + unplaced == required for every learner/subject
        for (const learner of learners) {
          for (const subjectId of subjectIds) {
            const expected = offerings.find((o) => o.id === subjectId)!.lessonsPerWeek;
            const placed = lessons.filter((l) => l.subjectId === subjectId && l.learnerIds?.includes(learner.admissionNo)).length;
            const unplaced = Math.max(0, expected - placed);
            expect(placed + unplaced).toBe(expected);
          }
        }
      }),
      { numRuns: 50 },
    );
  });
});
