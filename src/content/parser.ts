// Parses the OBU INFO portal "Degree Plan" page (DPLAN.php) into plain data.
//
// The page's `table.mainlist` has four kinds of rows:
//   1. Section header  – 2 cells, the second with colspan=10.
//      Underlined (<u>) headers are top-level groups ("COMMON CORE", "MAJOR(s)");
//      plain bold headers are sub-sections ("Major: MUSIC (Voice)").
//   2. Course row      – 11 cells; the first holds a nested `table.actions` with the Edit link.
//   3. Transfer row    – 5 cells, last one says "Transfer - <school>" or "Substitute - <source>".
//                        Belongs to the course row above it.
//   4. Note row        – 3 cells: blank, colspan=2 ("Not Required" or blank), colspan=9 note text.
//                        Belongs to the course row above it.

export type CourseStatus = "completed" | "in-progress" | "planned" | "unplanned" | "waived";

export interface Fulfillment {
  kind: string; // "Transfer", "Substitute", ...
  dept: string;
  number: string;
  source: string; // school or description
}

export interface Course {
  seq: string;
  dept: string;
  number: string;
  title: string;
  /** Hours as shown on the plan (only filled in once credit is earned). */
  hours: number | null;
  /** Credit hours implied by the course number (last digit + decimal, e.g. 1043 -> 3, 2060.5 -> 0.5). */
  expectedHours: number | null;
  grade: string;
  credit: string;
  jrSr: boolean;
  term: string;
  level: string;
  editUrl: string | null;
  notes: string[];
  notRequired: boolean;
  fulfilledBy: Fulfillment[];
  status: CourseStatus;
}

export interface Section {
  group: string;
  title: string;
  courses: Course[];
}

export interface DegreePlan {
  studentId: string;
  studentName: string;
  degree: string;
  majors: string[];
  catalogYear: string;
  advisor: string;
  version: string;
  sections: Section[];
}

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const cellText = (row: HTMLTableRowElement, i: number) => clean(row.cells[i]?.textContent);

const NON_PASSING = new Set(["F", "W", "WF", "WP", "I", "IP", "NC", "AU"]);
const SEASONS: Record<string, number> = { spring: 1, summer: 2, fall: 3 };

/** Sort key for "Fall 2023"-style terms. Unknown/empty terms sort last. */
export function termKey(term: string): number {
  const m = /(spring|summer|fall)\s+(\d{4})/i.exec(term);
  if (!m) return Number.MAX_SAFE_INTEGER;
  return Number(m[2]) * 10 + SEASONS[m[1].toLowerCase()];
}

/** The term a given date falls in (Jan–May Spring, Jun–Jul Summer, Aug–Dec Fall). */
export function currentTerm(now: Date): string {
  const month = now.getMonth();
  const season = month <= 4 ? "Spring" : month <= 6 ? "Summer" : "Fall";
  return `${season} ${now.getFullYear()}`;
}

function expectedHoursFor(number: string): number | null {
  const n = Number.parseFloat(number);
  if (!Number.isFinite(n) || n === 0) return null;
  return Math.round((n % 10) * 10) / 10;
}

function statusOf(c: Omit<Course, "status">, nowTerm: string): CourseStatus {
  if (c.notRequired) return "waived";
  if (c.grade && !NON_PASSING.has(c.grade.toUpperCase())) return "completed";
  if (c.term) {
    const t = termKey(c.term);
    if (t === termKey(nowTerm)) return "in-progress";
    return "planned";
  }
  return "unplanned";
}

/** Text that follows a <b>Label:</b> element, up to the next <b>. */
function labeledValue(root: ParentNode, label: string): string {
  const want = label.toLowerCase();
  for (const b of root.querySelectorAll("b")) {
    if (b.closest("table.mainlist")) continue;
    const text = clean(b.textContent).replace(/:$/, "").toLowerCase();
    if (text !== want) continue;
    let value = "";
    for (let n = b.nextSibling; n && n.nodeName !== "B"; n = n.nextSibling) {
      value += n.textContent ?? "";
    }
    return clean(value);
  }
  return "";
}

function parseHeader(doc: Document) {
  const root = doc.querySelector("#contents") ?? doc.body;
  const firstCell = clean(root.querySelector("table td")?.textContent);
  const idMatch = /^(\d+)\s+(.*)$/.exec(firstCell);
  const majors = ["Major", "Major 2", "Major 3"].map((l) => labeledValue(root, l)).filter(Boolean);
  return {
    studentId: idMatch?.[1] ?? "",
    studentName: idMatch?.[2] ?? firstCell,
    degree: labeledValue(root, "Degree"),
    majors,
    catalogYear: labeledValue(root, "Catalog Year"),
    advisor: labeledValue(root, "Advisor"),
    version: labeledValue(root, "Version"),
  };
}

/**
 * The degree plan's course table. Other portal pages (like the "List Plans" page) also use
 * `table.mainlist`, so we confirm it's the right one by its column headers.
 */
export function findPlanTable(doc: Document): HTMLTableElement | null {
  for (const table of doc.querySelectorAll<HTMLTableElement>("table.mainlist")) {
    const headers = Array.from(table.querySelectorAll("th"), (th) => clean(th.textContent).toLowerCase());
    if (["dept", "course", "grade"].every((h) => headers.includes(h))) return table;
  }
  return null;
}

export function parseDegreePlan(doc: Document, now: Date = new Date()): DegreePlan | null {
  const table = findPlanTable(doc);
  if (!table) return null;

  const nowTerm = currentTerm(now);
  const sections: Section[] = [];
  let group = "";
  let section: Section | null = null;
  let last: Omit<Course, "status"> | null = null;
  const pending: Omit<Course, "status">[] = [];

  const startSection = (title: string) => {
    section = { group, title, courses: [] };
    sections.push(section);
    last = null;
  };

  // table.rows only includes this table's own rows, not the nested `table.actions` rows.
  for (const row of Array.from(table.rows)) {
    const cells = row.cells;
    if (cells.length === 0 || cells[0].tagName === "TH") continue;

    // 1. Section header
    if (cells.length === 2 && cells[1].colSpan === 10) {
      const title = clean(cells[1].textContent);
      if (cells[1].querySelector("u")) group = title;
      startSection(title);
      continue;
    }

    // 2. Course row
    // (Identified by cell count alone: locked/submitted plans may have no Edit link in the first cell.)
    if (cells.length >= 11) {
      if (!section) startSection("Courses");
      const number = cellText(row, 3);
      const hoursText = cellText(row, 5);
      const course: Omit<Course, "status"> = {
        seq: cellText(row, 1),
        dept: cellText(row, 2),
        number: number === ".0" ? "" : number.replace(/\.0$/, ""),
        title: cellText(row, 4),
        hours: hoursText ? Number.parseFloat(hoursText) : null,
        expectedHours: expectedHoursFor(number),
        grade: cellText(row, 6),
        credit: cellText(row, 7),
        jrSr: cellText(row, 8).toUpperCase() === "Y",
        term: cellText(row, 9),
        level: cellText(row, 10),
        editUrl: cells[0].querySelector("a")?.href || null,
        notes: [],
        notRequired: false,
        fulfilledBy: [],
      };
      section!.courses.push(course as Course);
      pending.push(course);
      last = course;
      continue;
    }

    // 3. Transfer / substitute row
    if (cells.length === 5 && cells[4].colSpan === 7) {
      const label = clean(cells[4].querySelector("b")?.textContent).replace(/\s*-\s*$/, "");
      const full = clean(cells[4].textContent);
      const source = clean(full.slice(full.indexOf("-") + 1));
      const num = cellText(row, 3);
      last?.fulfilledBy.push({
        kind: label || "Transfer",
        dept: cellText(row, 2),
        number: num === ".0" ? "" : num.replace(/\.0$/, ""),
        source,
      });
      continue;
    }

    // 4. Note row
    if (cells.length === 3 && cells[2].colSpan === 9) {
      if (!last) continue;
      if (/not required/i.test(cellText(row, 1))) last.notRequired = true;
      const note = cellText(row, 2);
      if (note) last.notes.push(note);
      continue;
    }
  }

  for (const c of pending) (c as Course).status = statusOf(c, nowTerm);

  return {
    ...parseHeader(doc),
    sections: sections.filter((s) => s.courses.length > 0),
  };
}

export interface Progress {
  required: number;
  completed: number;
  inProgress: number;
  planned: number;
  unplanned: number;
  waived: number;
  hoursEarned: number;
  hoursRemaining: number;
}

export function progressOf(courses: Course[]): Progress {
  const p: Progress = {
    required: 0, completed: 0, inProgress: 0, planned: 0, unplanned: 0, waived: 0,
    hoursEarned: 0, hoursRemaining: 0,
  };
  for (const c of courses) {
    if (c.status === "waived") { p.waived++; continue; }
    p.required++;
    if (c.status === "completed") {
      p.completed++;
      p.hoursEarned += c.hours ?? c.expectedHours ?? 0;
    } else {
      if (c.status === "in-progress") p.inProgress++;
      else if (c.status === "planned") p.planned++;
      else p.unplanned++;
      p.hoursRemaining += c.expectedHours ?? 0;
    }
  }
  return p;
}
