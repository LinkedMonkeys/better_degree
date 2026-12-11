// Shared types and state helpers for the view.
import { currentTerm, termKey, type Course, type CourseStatus } from "./parser";
import { isFuture, nextTerm, upcomingTerm } from "./format";

// A course plus where it sits in the plan. `id` is positional, so it's stable across re-parses. */
export interface Item {
  id: string;
  course: Course;
  section: string;
  //Planned/unplanned courses can be dragged between semesters.
  movable: boolean;
  // Its semester differs from the portal's plan.
  moved: boolean;
}

// holds the course and its original semester (or unplanned) and its updated semester
export interface MoveEntry {
  item: Item;
  from: string | null;
  to: string | null;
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

// Where each movable course sits on the portal's plan: its term if that's in the future, otherwise unplanned.
export function initialPlacement(courses: { id: string; course: Course }[]): Placement {
  const p: Placement = {};
  for (const it of courses) p[it.id] = isFuture(it.course.term) ? it.course.term : null;
  return p;
}

//Future semesters to offer as drop targets: the next four, plus any already used.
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

// Apply planner moves to a course list.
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

// Lists every semester move to be saved
export function pendingMoves(items: Item[], original: Placement): MoveEntry[] {
  return (
    items
      .filter((it) => it.moved && it.course.changeUrl !== null)
      .map((it) => ({ item: it, from: original[it.id], to: it.course.term || null}))
  );
}
