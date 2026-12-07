// Hides the portal's own top section on the degree plan page: the "Degree Plan" heading,
// the student/degree info tables, and the button row (List Plans, GPA Totals, Print Plan,
// Edit Planned Semesters, Submit to Advisor, Delete Degree). Our view shows that info instead.

const MARK = "data-better-degree-hidden";

/** Hide everything in the plan table's container that comes before `anchor`. */
export function hideTopSection(anchor: Element) {
  for (let el = anchor.previousElementSibling; el; el = el.previousElementSibling) {
    if (el.hasAttribute(MARK)) continue;
    el.setAttribute(MARK, (el as HTMLElement).style.display);
    (el as HTMLElement).style.display = "none";
  }
}

/** Undo hideTopSection (used if we can't read the plan and back out). */
export function restoreTopSection(doc: Document) {
  for (const el of doc.querySelectorAll<HTMLElement>(`[${MARK}]`)) {
    el.style.display = el.getAttribute(MARK) ?? "";
    el.removeAttribute(MARK);
  }
}
