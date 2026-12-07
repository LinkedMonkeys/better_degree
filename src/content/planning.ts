// Shared types and state helpers for the view (kept out of .tsx files so those only export components).
import { currentTerm, termKey, type Course, type CourseStatus } from "./parser";
import { isFuture, nextTerm, upcomingTerm } from "./format";

/** A course plus where it sits in the plan. `id` is positional, so it's stable across re-parses. */
export interface Item {
  id: string;
  course: Course;
  section: string;
  /** Planned/unplanned courses can be dragged between semesters. */
  movable: boolean;
  /** Its semester differs from the portal's plan. */
  moved: boolean;
}

export type Placement = Record<string, string | null>; // item id -> term (null = unplanned)

export const STATUS_LABEL: Record<CourseStatus, string> = {
  completed: "Done",
  "in-progress": "In progress",
  planned: "Planned",
  unplanned: "Unplanned",
  waived: "Not required",
};

export const isMovableStatus = (s: CourseStatus) => s === "planned" || s === "unplanned";

/** Where each movable course sits on the portal's plan: its term if that's in the future, otherwise unplanned. */
export function initialPlacement(courses: { id: string; course: Course }[]): Placement {
  const p: Placement = {};
  for (const it of courses) p[it.id] = isFuture(it.course.term) ? it.course.term : null;
  return p;
}

/** Future semesters to offer as drop targets: the next four, plus any already used. */
export function initialSemesters(placement: Placement): string[] {
  const terms = new Set<string>();
  let t = upcomingTerm();
  for (let i = 0; i < 4; i++, t = nextTerm(t)) terms.add(t);
  for (const term of Object.values(placement)) if (term) terms.add(term);
  return [...terms].sort((a, b) => termKey(a) - termKey(b));
}

export type TermKind = "past" | "current" | "future";

export function termKind(term: string, now = new Date()): TermKind {
  const k = termKey(term), cur = termKey(currentTerm(now));
  return k < cur ? "past" : k === cur ? "current" : "future";
}

/** Apply planner moves to a course list. */
export function applyPlacement(base: Item[], placement: Placement, original: Placement): Item[] {
  return base.map((it) => {
    if (!it.movable) return it;
    const term = placement[it.id] ?? null;
    return {
      ...it,
      course: { ...it.course, term: term ?? "", status: term ? "planned" : "unplanned" },
      moved: term !== original[it.id],
    };
  });
}
