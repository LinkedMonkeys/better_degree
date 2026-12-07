// @vitest-environment jsdom
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { hideTopSection, restoreTopSection } from "./pageCleanup";
import { findPlanTable } from "./parser";

const FIXTURE = resolve(process.cwd(), "fixtures/dplan-sample.htm");

describe.skipIf(!existsSync(FIXTURE))("hideTopSection (saved page)", () => {
  const doc = new DOMParser().parseFromString(readFileSync(FIXTURE, "latin1"), "text/html");
  const table = findPlanTable(doc)!;
  const host = doc.createElement("div");
  table.before(host);

  const isHidden = (el: Element) => {
    for (let e: Element | null = el; e; e = e.parentElement) if ((e as HTMLElement).style.display === "none") return true;
    return false;
  };
  const button = (value: string) => doc.querySelector(`input[type=submit][value="${value}"]`)!;

  it("hides the heading, info tables, and button row but not our view or the plan table", () => {
    hideTopSection(host);
    for (const v of ["List Plans", "GPA Totals", "Print Plan", "Edit Planned Semesters", "Delete Degree"]) {
      expect(isHidden(button(v)), v).toBe(true);
    }
    expect(isHidden(doc.querySelector("h2")!)).toBe(true);
    expect(isHidden(host)).toBe(false);
    expect(isHidden(table)).toBe(false);
  });

  it("can be undone", () => {
    restoreTopSection(doc);
    expect(isHidden(button("List Plans"))).toBe(false);
  });
});
