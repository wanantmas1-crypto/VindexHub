import { describe, expect, it } from "vitest";
import { expandAggregatedDemand, importAggregatedDemandFromCsv, importLearnersFromCsv } from "../src";

describe("CSV import", () => {
  it("imports learner CSV with row-level validation", () => {
    const csv = [
      "admissionNo,stream,pathway,elective1,elective2,elective3",
      "A001,North,STEM,phy,chem,bio",
      "A002,South,STEM,phy,chem,cs",
    ].join("\n");

    const result = importLearnersFromCsv(csv);
    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toMatchObject({
      admissionNo: "A001",
      stream: "North",
      pathway: "STEM",
      electiveChoices: ["phy", "chem", "bio"],
    });
  });

  it("reports row-level errors and keeps valid rows", () => {
    const csv = [
      "admissionNo,stream,pathway,elective1,elective2,elective3",
      "A001,North,STEM,phy,chem,bio",
      ",South,STEM,phy,chem,cs",
      "A003,East,STEM,phy,chem",
    ].join("\n");

    const result = importLearnersFromCsv(csv);
    expect(result.rows).toHaveLength(1);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.some((e) => e.row === 2)).toBe(true);
    expect(result.errors.some((e) => e.row === 3)).toBe(true);
  });

  it("imports aggregated demand CSV", () => {
    const csv = [
      "stream,pathway,e1,e2,e3,count",
      "North,STEM,phy,chem,bio,30",
      "South,STEM,phy,chem,cs,18",
    ].join("\n");

    const result = importAggregatedDemandFromCsv(csv);
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { stream: "North", pathway: "STEM", elective1: "phy", elective2: "chem", elective3: "bio", count: 30 },
      { stream: "South", pathway: "STEM", elective1: "phy", elective2: "chem", elective3: "cs", count: 18 },
    ]);
  });

  it("reports invalid aggregated demand rows", () => {
    const csv = [
      "stream,pathway,e1,e2,e3,count",
      "North,STEM,phy,chem,bio,0",
      "South,STEM,phy,chem,cs,not-a-number",
    ].join("\n");

    const result = importAggregatedDemandFromCsv(csv);
    expect(result.rows).toHaveLength(0);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0].row).toBe(1);
    expect(result.errors[1].row).toBe(2);
  });

  it("expands aggregated demand into learner rows", () => {
    const learners = expandAggregatedDemand([
      { stream: "North", pathway: "STEM", elective1: "phy", elective2: "chem", elective3: "bio", count: 2 },
    ]);
    expect(learners).toHaveLength(2);
    expect(learners[0].admissionNo).toBe("AGG-0001");
    expect(learners[1].admissionNo).toBe("AGG-0002");
    expect(learners[0].electiveChoices).toEqual(["phy", "chem", "bio"]);
  });
});
