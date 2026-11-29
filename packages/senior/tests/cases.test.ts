import { describe, expect, it } from "vitest";
import { ALL_CASES } from "../fixtures/cases";
import { isFeasibleInThreeColumns, validateSenior } from "../src";

describe("Senior School fixtures (Cases 1-7)", () => {
  for (const fixture of ALL_CASES) {
    it(`${fixture.id}: ${fixture.name}`, () => {
      const result = validateSenior(fixture.timetable, fixture.learners);

      expect(result.summary.learnerClashes).toBe(fixture.expected.learnerClashes);
      expect(result.summary.teacherClashes).toBe(fixture.expected.teacherClashes);
      expect(result.summary.venueClashes).toBe(fixture.expected.venueClashes);

      if (fixture.expected.capacityViolations !== undefined) {
        expect(result.summary.capacityViolations).toBe(fixture.expected.capacityViolations);
      }
      if (fixture.expected.completenessViolations !== undefined) {
        expect(result.summary.completenessViolations).toBe(fixture.expected.completenessViolations);
      }

      if (fixture.expected.feasibleInThreeColumns !== undefined) {
        const feasible = isFeasibleInThreeColumns(fixture.learners);
        expect(feasible).toBe(fixture.expected.feasibleInThreeColumns);
      }
    });
  }

  it("case-3: conflict graph is a complete K4 and not 3-colourable", () => {
    const case3 = ALL_CASES.find((c) => c.id === "case-3");
    expect(case3).toBeDefined();
    const learners = case3!.learners;
    const subjects = [...new Set(learners.flatMap((l) => l.electiveChoices))];
    expect(subjects.sort()).toEqual(["agri", "bus", "cs", "fre"]);
    expect(isFeasibleInThreeColumns(learners, subjects)).toBe(false);
  });
});
