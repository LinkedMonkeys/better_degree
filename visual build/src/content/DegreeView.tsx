import { useMemo, useState } from "react";
import { progressOf, type DegreePlan } from "./parser";
import { fmtHours, titleCase, upcomingTerm, courseLabel } from "./format";
import { applyPlacement, initialPlacement, isMovableStatus, pendingMoves, type Item, type Placement } from "./planning";
import { SectionColumn } from "./SectionColumn";
import { SemesterColumn } from "./SemesterColumn";

// "Major 2: COMPUTER SCIENCE (…)" -> "Major 2 · Computer Science (…)"
function sectionLabel(title: string) {
  const m = /^(Major(?: \d)?):\s*(.*)$/.exec(title);
  return m ? `${m[1]} · ${titleCase(m[2])}` : titleCase(title);
}



export function DegreeView({
  plan,
  originalHidden,
  onToggleOriginal,
}: {
  plan: DegreePlan;
  originalHidden?: boolean;
  onToggleOriginal?: () => void;
}) {
  // Courses as the portal has them.
  const base = useMemo<Item[]>(
    () =>
      plan.sections.flatMap((s, si) =>
        s.courses.map((course, ci) => ({
          id: `${si}:${ci}`,
          course,
          section: sectionLabel(s.title),
          movable: isMovableStatus(course.status),
          moved: false,
        })),
      ),
    [plan],
  );
  const original = useMemo(() => initialPlacement(base.filter((it) => it.movable)), [base]);

  // Semester moves made on the right. Both halves render from 'items'.
  const [placement, setPlacement] = useState<Placement>(original);
  const items = useMemo(() => applyPlacement(base, placement, original), [base, placement, original]);
  const changed = items.some((it) => it.moved);
  const handleSave = () => {
    const listOfMoves = pendingMoves(items, original);
    if (!listOfMoves) {
      window.alert("Nothing can be saved");
      return;
    }
    const changes = listOfMoves.map((move) => `${courseLabel(move.item.course)}: ${move.from ?? "Unplanned"} -> ${move.to ?? "Unplanned"}`).join("\n");
    const message = "Save these changes to the portal?\n\n" + changes;
    if (window.confirm(message)) console.log(listOfMoves);
  };
  const [resetKey, setResetKey] = useState(0);

  const total = progressOf(base.map((it) => it.course));
  const remainingCount = total.inProgress + total.planned + total.unplanned;
  const pctDone = total.required ? Math.round((total.completed / total.required) * 100) : 0;

  return (
    <div className="bd">
      <header className="hero">
        <div>
          <p className="eyebrow">Degree Overview</p>
          <h1>{titleCase(plan.studentName)}</h1>
          <p className="muted">
            {titleCase(plan.degree)} · Catalog {plan.catalogYear}
            {plan.advisor && ` · Advisor: ${plan.advisor}`}
          </p>
          <div className="majors">{plan.majors.map((m) => <span key={m} className="chip">{m}</span>)}</div>
        </div>
        {onToggleOriginal && (
          <button className="btn ghost" onClick={onToggleOriginal}>
            {originalHidden ? "Show original table" : "Hide original table"}
          </button>
        )}
      </header>

      <div className="summary">
        <div className="summary-card done">
          <span className="label">Completed Credits</span>
          <span className="value">{fmtHours(total.hoursEarned)}</span>
          <span className="sub">{total.completed} of {total.required} courses · {pctDone}%</span>
        </div>
        <div className="summary-card left">
          <span className="label">Remaining Credits</span>
          <span className="value">{fmtHours(total.hoursRemaining)}</span>
          <span className="sub">{remainingCount} courses to go</span>
        </div>
        <div className="summary-card next">
          <span className="label">Next Semester</span>
          <span className="value">{upcomingTerm()}</span>
          <span className="sub">{total.inProgress} courses in progress now</span>
        </div>
      </div>

      <div className="bar" title={`${total.completed} done · ${total.inProgress} in progress · ${total.planned} planned`}>
        <span className="seg completed" style={{ width: `${(total.completed / (total.required || 1)) * 100}%` }} />
        <span className="seg in-progress" style={{ width: `${(total.inProgress / (total.required || 1)) * 100}%` }} />
        <span className="seg planned" style={{ width: `${(total.planned / (total.required || 1)) * 100}%` }} />
      </div>

      <div className="columns">
        <SectionColumn items={items} />
        <SemesterColumn
          key={resetKey}
          items={items}
          original={original}
          setPlacement={setPlacement}
          changed={changed}
          onReset={() => {
            setPlacement(original);
            setResetKey((k) => k + 1); // also drops any semesters added by hand
          }}
          onSave={handleSave}
        />
      </div>
    </div>
  );
}
