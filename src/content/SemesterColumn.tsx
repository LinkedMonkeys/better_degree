// Right half: every course grouped by semester, with an "Unplanned" group at the top.
// Planned/unplanned courses can be dragged between Unplanned and future semesters.
// Purely visual for now — nothing here is sent back to the portal.
import { useState, type DragEvent } from "react";
import { CourseRow } from "./CourseRow";
import { credits, fmtHours, nextTerm, upcomingTerm } from "./format";
import { termKey } from "./parser";
import { initialSemesters, termKind, type Item, type Placement } from "./planning";

const HEAVY_LOAD = 18; // hours; OBU treats more than this as an overload
const UNPLANNED = "__unplanned";

export function SemesterColumn({
  items, original, setPlacement, changed, onReset,
}: {
  items: Item[];
  original: Placement;
  setPlacement: (update: (p: Placement) => Placement) => void;
  changed: boolean;
  onReset: () => void;
}) {
  const [futureTerms, setFutureTerms] = useState(() => initialSemesters(original));
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  const move = (id: string, term: string | null) => setPlacement((p) => ({ ...p, [id]: term }));
  const shown = items.filter((it) => it.course.status !== "waived");

  // Group by semester: every term a course is in, plus the empty future semesters offered as drop targets.
  const byTerm = new Map<string, Item[]>();
  for (const t of futureTerms) byTerm.set(t, []);
  const unplanned: Item[] = [];
  const noTerm: Item[] = [];
  for (const it of shown) {
    if (it.course.term) byTerm.set(it.course.term, [...(byTerm.get(it.course.term) ?? []), it]);
    else if (it.movable) unplanned.push(it);
    else noTerm.push(it);
  }
  const terms = [...byTerm.keys()].sort((a, b) => termKey(a) - termKey(b));
  const moveTargets = terms.filter((t) => termKind(t) === "future");

  const addSemester = () => {
    const last = futureTerms[futureTerms.length - 1] ?? upcomingTerm();
    setFutureTerms([...futureTerms, nextTerm(last)]);
  };

  // Drag-and-drop. The dragged id is kept in state (dataTransfer is only readable on drop).
  const dragProps = (it: Item) =>
    it.movable
      ? {
          draggable: true,
          onDragStart: (e: DragEvent) => {
            setDragging(it.id);
            e.dataTransfer.setData("text/plain", it.id);
            e.dataTransfer.effectAllowed = "move";
          },
          onDragEnd: () => {
            setDragging(null);
            setDropTarget(null);
          },
        }
      : undefined;

  const dropProps = (key: string) => ({
    onDragOver: (e: DragEvent) => {
      if (!dragging) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (dropTarget !== key) setDropTarget(key);
    },
    onDragLeave: (e: DragEvent) => {
      if (!(e.currentTarget as Node).contains(e.relatedTarget as Node)) setDropTarget(null);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      const id = dragging ?? e.dataTransfer.getData("text/plain");
      if (items.some((it) => it.id === id && it.movable)) move(id, key === UNPLANNED ? null : key);
      setDropTarget(null);
    },
  });

  // Keyboard/click alternative to dragging.
  const moveSelect = (it: Item) =>
    it.movable && (
      <select
        className="move-select"
        aria-label={`Move ${it.course.title}`}
        value={it.course.term || UNPLANNED}
        onChange={(e) => move(it.id, e.target.value === UNPLANNED ? null : e.target.value)}
        onClick={(e) => e.stopPropagation()}
      >
        <option value={UNPLANNED}>Unplanned</option>
        {moveTargets.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
    );

  const row = (it: Item) => (
    <CourseRow key={it.id} it={it} detail={it.section} extra={moveSelect(it)} dragProps={dragProps(it)} />
  );

  return (
    <section className={`col-panel ${dragging ? "is-dragging" : ""}`}>
      <div className="col-title">
        <h2>By Semester</h2>
        {changed
          ? <button className="btn ghost small" onClick={onReset}>Reset to portal plan</button>
          : <span className="muted small">Drag courses to plan them. Changes aren't saved to the portal.</span>}
      </div>

      <div className="col-scroll">
      <div className={`group unplanned drop-zone ${dropTarget === UNPLANNED ? "drop" : ""}`} {...dropProps(UNPLANNED)}>
        <div className="group-head">
          <span className="group-name">Unplanned</span>
          <span className="group-meta">{unplanned.length} course{unplanned.length === 1 ? "" : "s"}</span>
        </div>
        <div className="rows">
          {unplanned.map(row)}
          {unplanned.length === 0 && <p className="empty">Drag a course here to unschedule it.</p>}
        </div>
      </div>

      {terms.map((term) => {
        const its = byTerm.get(term)!;
        const kind = termKind(term);
        const hrs = its.reduce((n, it) => n + credits(it.course), 0);
        const heavy = kind !== "past" && hrs > HEAVY_LOAD;
        const droppable = kind === "future";
        return (
          <details
            key={term}
            open
            className={`group term ${kind} ${droppable ? "drop-zone" : ""} ${dropTarget === term ? "drop" : ""}`}
            {...(droppable ? dropProps(term) : {})}
          >
            <summary>
              <span className="group-name">
                {term}
                {kind === "current" && <span className="tag now">Now</span>}
              </span>
              <span className={`group-meta ${heavy ? "warn" : ""}`}>
                {its.length} course{its.length === 1 ? "" : "s"} · {fmtHours(hrs)} cr
                {heavy && " · overload"}
              </span>
            </summary>
            <div className="rows">
              {its.map(row)}
              {its.length === 0 && <p className="empty">Drop courses here to plan {term}.</p>}
            </div>
          </details>
        );
      })}

      <button className="btn ghost add-term" onClick={addSemester}>＋ Add semester</button>

      {noTerm.length > 0 && (
        <details className="group term past" open>
          <summary>
            <span className="group-name">No semester listed</span>
            <span className="group-meta">{noTerm.length} courses</span>
          </summary>
          <div className="rows">{noTerm.map(row)}</div>
        </details>
      )}
      </div>
    </section>
  );
}
