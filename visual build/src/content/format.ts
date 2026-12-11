import { currentTerm, termKey, type Course } from "./parser";

// Words the portal abbreviates that should stay uppercase.
const KEEP_UPPER = /^(i|ii|iii|iv|v|vi|obu|ap|us|ar|ok)$/i;

export function titleCase(s: string) {
  return s
    .toLowerCase()
    .split(" ")
    .map((w) => (KEEP_UPPER.test(w.replace(/[^a-z]/g, "")) ? w.toUpperCase() : w.replace(/[a-z]/, (ch) => ch.toUpperCase())))
    .join(" ");
}

export const courseCode = (c: { dept: string; number: string }) =>
  c.dept || c.number ? `${c.dept} ${c.number}`.trim() : "—";

export function courseLabel(course: Course): string{
  if (course.dept || course.number) return courseCode(course);
  return titleCase(course.title);
}

export const credits = (c: Course) => c.hours ?? c.expectedHours ?? 0;

export const fmtHours = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}`;

// The regular (Spring/Fall) term after the given one.
export function nextTerm(term: string): string {
  const m = /(winter|spring|summer|fall)\s+(\d{4})/i.exec(term);
  if (!m) return term;
  const year = Number(m[2]);
  const season = m[1].toLowerCase();
  if (season === "fall") {
    return `Spring ${year + 1}`;
  } else if (season === "winter") {
    return `Spring ${year}`;
  } else { // summer or spring
    return `Fall ${year}`;
  }
}

// First regular semester after today.
export const upcomingTerm = (now = new Date()) => nextTerm(currentTerm(now));

export const isFuture = (term: string, now = new Date()) =>
  termKey(term) !== Number.MAX_SAFE_INTEGER && termKey(term) > termKey(currentTerm(now));
