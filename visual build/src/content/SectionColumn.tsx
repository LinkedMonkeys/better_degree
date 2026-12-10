// Left half: every course grouped by its requirement section. Read-only; it reflects
// whatever semester the course has on the right-hand side.
import { CourseRow } from "./CourseRow";
import { fmtHours, credits } from "./format";
import { progressOf } from "./parser";
import type { Item } from "./planning";

export function SectionColumn({ items }: { items: Item[] }) {
  const groups = new Map<string, Item[]>();
  
  for (const it of items) {
    if (!groups.has(it.section)) {
      groups.set(it.section, []);
    }
    groups.get(it.section)!.push(it);
  }
  


  return (
    <section className="col-panel">
      <div className="col-title">
        <h2>By Section</h2>
        <span className="muted small">Every requirement on your plan</span>
      </div>
      <div className="col-scroll">
      {[...groups].map(([section, its]) => {
        const p = progressOf(its.map((it) => it.course));
        const hrs = its.filter((it) => it.course.status !== "waived").reduce((n, it) => n + credits(it.course), 0);
        return (
          <details key={section} className="group" open>
            <summary>
              <span className="group-name">{section}</span>
              <span className="group-meta">
                {p.completed}/{p.required} done · {fmtHours(hrs)} cr
                <span className="mini-bar">
                  <span className="seg completed" style={{ width: `${(p.completed / (p.required || 1)) * 100}%` }} />
                  <span className="seg in-progress" style={{ width: `${(p.inProgress / (p.required || 1)) * 100}%` }} />
                  <span className="seg planned" style={{ width: `${(p.planned / (p.required || 1)) * 100}%` }} />
                </span>
              </span>
            </summary>
            <div className="rows">
              {its.map((it) => (
                <CourseRow key={it.id} it={it} detail={it.course.term || (it.course.status === "waived" ? "" : "No semester")} />
              ))}
            </div>
          </details>
        );
      })}
      </div>
    </section>
  );
}
