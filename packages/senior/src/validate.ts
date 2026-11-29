import type {
  Learner,
  SeniorTimetable,
  SubjectOffering,
  ValidationIssue,
  ValidationResult,
} from "./schemas";

export type ValidateSeniorOptions = {
  /** Max learners per teaching group. When omitted, only venue capacity is checked. */
  maxGroupSize?: number;
  /**
   * Resolve required subject offering IDs for a learner. When omitted, the
   * validator derives requirements from offerings: core offerings for the
   * learner pathway, the learner's three elective choices, and compulsory
   * non-elective learning areas that apply to all pathways.
   */
  requiredSubjectIdsForLearner?: (learner: Learner) => string[];
};

function slotKey(day: number, period: number): string {
  return `${day}:${period}`;
}

function issue(
  code: ValidationIssue["code"],
  message: string,
  extra: Partial<ValidationIssue> = {},
): ValidationIssue {
  return { code, message, ...extra };
}

function defaultRequiredSubjectIds(
  learner: Learner,
  offerings: SubjectOffering[],
): string[] {
  const required = new Set<string>();
  for (const offering of offerings) {
    if (!offering.pathways.includes(learner.pathway)) continue;
    const isChosenElective = learner.electiveChoices.includes(offering.id);
    const isCompulsoryAll =
      !offering.isCore &&
      offering.cluster === null &&
      offering.pathways.length >= 3;
    if (offering.isCore || isChosenElective || isCompulsoryAll) {
      required.add(offering.id);
    }
  }

  // Resolve variantOf groups: when multiple required offerings share a variantOf,
  // keep those that are explicitly chosen electives, otherwise keep all pathway
  // matches (data should make this unambiguous). This keeps validation data-driven.
  const byVariant = new Map<string, SubjectOffering[]>();
  for (const id of required) {
    const offering = offerings.find((o) => o.id === id);
    if (!offering?.variantOf) continue;
    const list = byVariant.get(offering.variantOf) ?? [];
    list.push(offering);
    byVariant.set(offering.variantOf, list);
  }
  for (const [variant, group] of byVariant) {
    if (group.length <= 1) continue;
    const chosen = group.filter((o) => learner.electiveChoices.includes(o.id));
    const keep = new Set((chosen.length > 0 ? chosen : group).map((o) => o.id));
    for (const o of group) {
      if (!keep.has(o.id)) required.delete(o.id);
    }
    // If still ambiguous, keep the one whose pathway is narrowest match; fallback stable.
    const remaining = [...required]
      .map((id) => offerings.find((o) => o.id === id))
      .filter((o): o is SubjectOffering => o?.variantOf === variant);
    if (remaining.length > 1) {
      remaining.sort((a, b) => a.pathways.length - b.pathways.length || a.id.localeCompare(b.id));
      for (const o of remaining.slice(1)) required.delete(o.id);
    }
  }

  return [...required];
}

export function getRequiredSubjectIdsForLearner(
  learner: Learner,
  offerings: SubjectOffering[],
  options?: ValidateSeniorOptions,
): string[] {
  if (options?.requiredSubjectIdsForLearner) {
    return options.requiredSubjectIdsForLearner(learner);
  }
  return defaultRequiredSubjectIds(learner, offerings);
}

export function validateSenior(
  timetable: SeniorTimetable,
  learners: Learner[],
  options: ValidateSeniorOptions = {},
): ValidationResult {
  const issues: ValidationIssue[] = [];
  const { daysPerWeek, periodsPerDay } = timetable;

  const venueById = new Map(timetable.venues.map((v) => [v.id, v]));
  const groupById = new Map(timetable.groups.map((g) => [g.id, g]));
  const offeringById = new Map(timetable.offerings.map((o) => [o.id, o]));

  // Basic slot bounds
  for (const lesson of timetable.lessons) {
    if (lesson.day < 0 || lesson.day >= daysPerWeek || lesson.period < 0 || lesson.period >= periodsPerDay) {
      issues.push(
        issue("VENUE_CLASH", "Lesson slot is outside the timetable grid", {
          slot: { day: lesson.day, period: lesson.period },
          groupIds: [lesson.groupId],
          subjectId: lesson.subjectId,
        }),
      );
    }
  }

  // Learner, teacher, venue clashes
  const learnerSlotMap = new Map<string, string[]>(); // learner@slot -> groupIds
  const teacherSlotMap = new Map<string, string[]>();
  const venueSlotMap = new Map<string, string[]>();

  for (const lesson of timetable.lessons) {
    const key = slotKey(lesson.day, lesson.period);
    const group = groupById.get(lesson.groupId);
    const learnerIds = lesson.learnerIds ?? group?.learnerIds ?? [];

    for (const learnerId of learnerIds) {
      const mapKey = `${learnerId}@${key}`;
      const list = learnerSlotMap.get(mapKey) ?? [];
      list.push(lesson.groupId);
      learnerSlotMap.set(mapKey, list);
    }

    if (lesson.teacherId) {
      const mapKey = `${lesson.teacherId}@${key}`;
      const list = teacherSlotMap.get(mapKey) ?? [];
      list.push(lesson.groupId);
      teacherSlotMap.set(mapKey, list);
    }

    if (lesson.venueId) {
      const mapKey = `${lesson.venueId}@${key}`;
      const list = venueSlotMap.get(mapKey) ?? [];
      list.push(lesson.groupId);
      venueSlotMap.set(mapKey, list);
    }
  }

  for (const [mapKey, groupIds] of learnerSlotMap) {
    const uniqueGroupIds = [...new Set(groupIds)];
    if (uniqueGroupIds.length <= 1) continue;
    const [learnerId, key] = mapKey.split("@");
    const [day, period] = key.split(":").map(Number);
    issues.push(
      issue("LEARNER_CLASH", `Learner ${learnerId} is scheduled in multiple groups at the same slot`, {
        slot: { day, period },
        learnerId,
        groupIds: uniqueGroupIds,
      }),
    );
  }

  for (const [mapKey, groupIds] of teacherSlotMap) {
    const uniqueGroupIds = [...new Set(groupIds)];
    if (uniqueGroupIds.length <= 1) continue;
    const [teacherId, key] = mapKey.split("@");
    const [day, period] = key.split(":").map(Number);
    issues.push(
      issue("TEACHER_CLASH", `Teacher ${teacherId} is scheduled in multiple groups at the same slot`, {
        slot: { day, period },
        teacherId,
        groupIds: uniqueGroupIds,
      }),
    );
  }

  for (const [mapKey, groupIds] of venueSlotMap) {
    const uniqueGroupIds = [...new Set(groupIds)];
    if (uniqueGroupIds.length <= 1) continue;
    const [venueId, key] = mapKey.split("@");
    const [day, period] = key.split(":").map(Number);
    issues.push(
      issue("VENUE_CLASH", `Venue ${venueId} hosts multiple groups at the same slot`, {
        slot: { day, period },
        venueId,
        groupIds: uniqueGroupIds,
      }),
    );
  }

  // Capacity / group size
  for (const group of timetable.groups) {
    const size = group.learnerCount ?? group.learnerIds.length;
    if (options.maxGroupSize !== undefined && size > options.maxGroupSize) {
      issues.push(
        issue("GROUP_SIZE_EXCEEDED", `Group ${group.id} exceeds configured maximum group size`, {
          groupIds: [group.id],
          subjectId: group.subjectId,
          actualLessons: size,
          expectedLessons: options.maxGroupSize,
        }),
      );
    }
    if (group.venueId) {
      const venue = venueById.get(group.venueId);
      if (venue && size > venue.capacity) {
        issues.push(
          issue("CAPACITY_EXCEEDED", `Group ${group.id} exceeds venue ${group.venueId} capacity`, {
            groupIds: [group.id],
            venueId: group.venueId,
            subjectId: group.subjectId,
            actualLessons: size,
            expectedLessons: venue.capacity,
          }),
        );
      }
    }
  }

  // Completeness: each learner receives full required weekly lessons
  const lessonsByLearner = new Map<string, Map<string, number>>();
  for (const lesson of timetable.lessons) {
    const group = groupById.get(lesson.groupId);
    const learnerIds = lesson.learnerIds ?? group?.learnerIds ?? [];
    for (const learnerId of learnerIds) {
      const bySubject = lessonsByLearner.get(learnerId) ?? new Map<string, number>();
      bySubject.set(lesson.subjectId, (bySubject.get(lesson.subjectId) ?? 0) + 1);
      lessonsByLearner.set(learnerId, bySubject);
    }
  }

  for (const learner of learners) {
    const requiredSubjectIds = getRequiredSubjectIdsForLearner(learner, timetable.offerings, options);
    const bySubject = lessonsByLearner.get(learner.admissionNo) ?? new Map<string, number>();
    for (const subjectId of requiredSubjectIds) {
      const offering = offeringById.get(subjectId);
      const expected = offering?.lessonsPerWeek ?? 0;
      const actual = bySubject.get(subjectId) ?? 0;
      if (actual < expected) {
        issues.push(
          issue(
            "INCOMPLETE_LESSONS",
            `Learner ${learner.admissionNo} is missing lessons for ${subjectId}`,
            {
              learnerId: learner.admissionNo,
              subjectId,
              expectedLessons: expected,
              actualLessons: actual,
            },
          ),
        );
      }
    }
  }

  const summary = {
    learnerClashes: issues.filter((i) => i.code === "LEARNER_CLASH").length,
    teacherClashes: issues.filter((i) => i.code === "TEACHER_CLASH").length,
    venueClashes: issues.filter((i) => i.code === "VENUE_CLASH").length,
    capacityViolations: issues.filter(
      (i) => i.code === "CAPACITY_EXCEEDED" || i.code === "GROUP_SIZE_EXCEEDED",
    ).length,
    completenessViolations: issues.filter((i) => i.code === "INCOMPLETE_LESSONS").length,
  };

  return {
    valid: issues.length === 0,
    issues,
    summary,
  };
}
