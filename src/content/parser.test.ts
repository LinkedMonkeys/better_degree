// @vitest-environment jsdom
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseDegreePlan, progressOf, termKey } from "./parser";

// Save the degree plan frame from the portal (Ctrl+S) to fixtures/dplan-sample.htm to run this.
const FIXTURE = resolve(process.cwd(), "fixtures/dplan-sample.htm");
const hasFixture = existsSync(FIXTURE);

const load = () =>
  new DOMParser().parseFromString(readFileSync(FIXTURE, "latin1"), "text/html");

describe.skipIf(!hasFixture)("parseDegreePlan (saved page)", () => {
  const plan = parseDegreePlan(load(), new Date("2026-12-03"))!;
  const all = plan.sections.flatMap((s) => s.courses);

  it("reads the header", () => {
    expect(plan.degree).toBe("BACHELOR OF ARTS");
    expect(plan.majors).toHaveLength(2);
    expect(plan.catalogYear).toBe("2024-25");
    expect(plan.studentId).toMatch(/^\d+$/);
  });

  it("splits sections and courses", () => {
    expect(plan.sections.map((s) => s.title)).toContain("COMMON CORE");
    expect(plan.sections.some((s) => s.title.startsWith("Major:"))).toBe(true);
    expect(plan.sections.find((s) => s.title === "MAJOR(s)")).toBeUndefined();
    expect(all.length).toBeGreaterThan(50);
  });

  it("parses a course row", () => {
    const c = all.find((c) => c.dept === "CORE" && c.number === "1043")!;
    expect(c.title).toBe("ENGLISH COMP I");
    expect(c.hours).toBe(3);
    expect(c.grade).toBe("B");
    expect(c.term).toBe("Fall 2022");
    expect(c.status).toBe("completed");
    expect(c.fulfilledBy[0]).toMatchObject({ kind: "Transfer", dept: "ENGL", number: "1013" });
  });

  it("attaches notes and Not Required", () => {
    const c = all.find((c) => c.dept === "CORE" && c.number === "2243")!;
    expect(c.notRequired).toBe(true);
    expect(c.status).toBe("waived");
    expect(c.notes[0]).toMatch(/not required under new catalog/i);
  });

  it("marks current-term and future courses", () => {
    const capstone = all.find((c) => c.dept === "CSCI" && c.number === "4303")!;
    expect(capstone.status).toBe("in-progress");
    expect(capstone.jrSr).toBe(true);
    expect(capstone.expectedHours).toBe(3);
  });

  it("computes progress", () => {
    const p = progressOf(all);
    expect(p.completed + p.inProgress + p.planned + p.unplanned).toBe(p.required);
    expect(p.hoursEarned).toBeGreaterThan(0);
  });
});

describe("termKey", () => {
  it("orders terms chronologically", () => {
    const terms = ["Fall 2024", "Spring 2024", "Summer 2024", ""];
    expect([...terms].sort((a, b) => termKey(a) - termKey(b))).toEqual([
      "Spring 2024", "Summer 2024", "Fall 2024", "",
    ]);
  });
});

describe("findPlanTable / parseDegreePlan (synthetic pages)", () => {
  const page = (body: string) => new DOMParser().parseFromString(`<div id="contents">${body}</div>`, "text/html");

  it("ignores other portal tables that use table.mainlist", () => {
    const doc = page(`<table class="mainlist"><tr><th>Degree</th><th>Version</th><th>Status</th></tr>
      <tr><td>BACHELOR OF ARTS</td><td>2</td><td>Submitted</td></tr></table>`);
    expect(parseDegreePlan(doc)).toBeNull();
  });

  it("reads course rows that have no Edit link (locked plans)", () => {
    const doc = page(`<table class="mainlist">
      <tr><th>Action</th><th>Sec</th><th>Dept</th><th>Course</th><th>Description</th><th>Hours</th>
          <th>Grade</th><th>Credit</th><th>JR/SR</th><th>Plan/Complete Sem</th><th>Course Level</th></tr>
      <tr><td></td><td colspan="10"><b><u>COMMON CORE</u></b></td></tr>
      <tr><td>&nbsp;</td><td>10</td><td>CORE</td><td>1002.0</td><td>OBU CONNECTIONS</td><td>2.0</td>
          <td>A</td><td></td><td></td><td>Fall 2023</td><td>Freshman</td></tr></table>`);
    const plan = parseDegreePlan(doc)!;
    expect(plan.sections[0].courses[0]).toMatchObject({ dept: "CORE", number: "1002", status: "completed", editUrl: null });
  });
});
