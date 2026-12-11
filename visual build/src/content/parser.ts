// Parses the OBU INFO portal "Degree Plan" page (DPLAN.php) into plain data.
//
// The page's `table.mainlist` has four kinds of rows:
//   1. Section header  – 2 cells, the second spans 10 columns ("COMMON CORE", "Major: MUSIC (Voice)").
//   2. Course row      – 11 cells: Action, Sec, Dept, Course, Description, Hours, Grade, Credit,
//                        JR/SR, Plan/Complete Sem, Course Level.
//   3. Transfer row    – 5 cells; the last says "Transfer - <school>" or "Substitute - <source>".
//                        It describes the course row above it.
//   4. Note row        – 3 cells: blank, "Not Required" (or blank), and the note text.
//                        It describes the course row above it.

export type CourseStatus = "completed" | "in-progress" | "planned" | "unplanned" | "waived";

export interface Fulfillment {
  kind: string; // "Transfer", "Substitute", ...
  source: string; // school or description
}

export interface Course {
  dept: string;
  number: string;
  title: string;
  // Hours as shown on the plan (only filled in once credit is earned).
  hours: number | null;
  // Credit hours implied by the course number
  expectedHours: number | null;
  grade: string;
  term: string;
  notes: string[];
  notRequired: boolean;
  fulfilledBy: Fulfillment[];
  status: CourseStatus;
  changeUrl: string | null; // Course's Change link for changes to be made
}

export interface Section {
  title: string;
  courses: Course[];
}

export interface DegreePlan {
  studentName: string;
  degree: string;
  majors: string[];
  catalogYear: string;
  advisor: string;
  sections: Section[];
}

// Collapse whitespace (including &nbsp;) and trim.
const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const cellText = (row: HTMLTableRowElement, i: number) => clean(row.cells[i]?.textContent);
// "1043.0" -> "1043", ".0" (no course) -> ""
const courseNumber = (s: string) => (s === ".0" ? "" : s.replace(/\.0$/, ""));

const NON_PASSING = new Set(["F", "W", "WF", "WP", "I", "IP", "NC", "AU"]);
const SEASONS: Record<string, number> = { winter: 0, spring: 1, summer: 2, fall: 3};

// Sort key for "Fall 2023"-style terms (Fall 2023 -> 20233). Unknown/empty terms sort last.
export function termKey(term: string): number {
  const m = /(winter|spring|summer|fall)\s+(\d{4})/i.exec(term);
  if (!m) return Number.MAX_SAFE_INTEGER;
  return Number(m[2]) * 10 + SEASONS[m[1].toLowerCase()];
}

// The term a given date falls in
export function currentTerm(now: Date): string {
  const month = now.getMonth();
  const season = month === 0 ? "Winter" : month <= 4 ? "Spring" : month <= 6 ? "Summer" : "Fall";
  return `${season} ${now.getFullYear()}`;
}

function expectedHoursFor(number: string): number | null {
  const n = courseNumber(number);
  if (!n) return null;

  const [whole, decimal] = n.split(".");
  const lastDigit = Number(whole.slice(-1));
  const halfCredit = decimal === "5" ? 0.5 : 0;

  return lastDigit + halfCredit;
}

function statusOf(c: Course, nowTerm: string): CourseStatus {
  if (c.notRequired) return "waived";
  if (c.grade && !NON_PASSING.has(c.grade.toUpperCase())) return "completed";
  if (!c.term) return "unplanned";
  return termKey(c.term) === termKey(nowTerm) ? "in-progress" : "planned";
}

// Text that follows a <b>Label:</b> element, up to the next <b>.
function labeledValue(root: ParentNode, label: string): string {
  const want = label.toLowerCase();
  for (const b of root.querySelectorAll("b")) {
    if (b.closest("table.mainlist")) continue;
    if (clean(b.textContent).replace(/:$/, "").toLowerCase() !== want) continue;
    let value = "";
    for (let n = b.nextSibling; n && n.nodeName !== "B"; n = n.nextSibling) {
      value += n.textContent ?? "";
    }
    return clean(value);
  }
  return "";
}

// The student/degree info above the course table.
function parseHeader(doc: Document) {
  const root = doc.querySelector("#contents") ?? doc.body;
  // The first cell reads "<student id> <name>".
  const firstCell = clean(root.querySelector("table td")?.textContent);
  return {
    studentName: firstCell.replace(/^\d+\s+/, ""),
    degree: labeledValue(root, "Degree"),
    majors: ["Major", "Major 2", "Major 3"].map((l) => labeledValue(root, l)).filter(Boolean),
    catalogYear: labeledValue(root, "Catalog Year"),
    advisor: labeledValue(root, "Advisor"),
  };
}

// The degree plan's course table. Other portal pages (like the "List Plans" page) also use
// 'table.mainlist', so we confirm it's the right one by its column headers.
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

  const sections: Section[] = [];
  let section: Section | null = null; // the section we're adding courses to
  let last: Course | null = null; // the course that transfer/note rows belong to

  // table.rows only includes this table's own rows, not the rows of tables nested inside it.
  for (const row of Array.from(table.rows)) {
    const cells = row.cells;
    if (cells.length === 0 || cells[0].tagName === "TH") continue;

    // 1. Section header
    if (cells.length === 2 && cells[1].colSpan === 10) {
      section = { title: clean(cells[1].textContent), courses: [] };
      sections.push(section);
      last = null;
      continue;
    }

    // 2. Course row
    if (cells.length >= 11) {
      if (!section) {
        section = { title: "Courses", courses: [] };
        sections.push(section);
      }
      const number = cellText(row, 3);
      const hours = cellText(row, 5);
      last = {
        dept: cellText(row, 2),
        number: courseNumber(number),
        title: cellText(row, 4),
        hours: hours ? Number.parseFloat(hours) : null,
        expectedHours: expectedHoursFor(number),
        grade: cellText(row, 6),
        term: cellText(row, 9),
        notes: [],
        notRequired: false,
        fulfilledBy: [],
        status: "unplanned", // set below, once the note rows (which can say "Not Required") are read
        changeUrl: cells[0].querySelector<HTMLAnchorElement>("a[href*='mode=Change']")?.href ?? null,
      };
      section.courses.push(last);
      continue;
    }

    // 3. Transfer / substitute row: "<b>Transfer - </b>NORTHWEST ARK COMM COLLEGE"
    if (cells.length === 5 && cells[4].colSpan === 7) {
      const kind = clean(cells[4].querySelector("b")?.textContent).replace(/\s*-\s*$/, "");
      const text = clean(cells[4].textContent);
      last?.fulfilledBy.push({ kind: kind || "Transfer", source: clean(text.slice(text.indexOf("-") + 1)) });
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

  const nowTerm = currentTerm(now);
  for (const s of sections) for (const c of s.courses) c.status = statusOf(c, nowTerm);

  return {
    ...parseHeader(doc),
    // Group headers like "MAJOR(s)" have no courses of their own.
    sections: sections.filter((s) => s.courses.length > 0),
  };
}

export interface Progress {
  required: number;
  completed: number;
  inProgress: number;
  planned: number;
  unplanned: number;
  hoursEarned: number;
  hoursRemaining: number;
}

// Totals for the summary cards and progress bars. "Not required" courses don't count.
export function progressOf(courses: Course[]): Progress {
  const p: Progress = { required: 0, completed: 0, inProgress: 0, planned: 0, unplanned: 0, hoursEarned: 0, hoursRemaining: 0 };
  for (const c of courses) {
    if (c.status === "waived") continue;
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
