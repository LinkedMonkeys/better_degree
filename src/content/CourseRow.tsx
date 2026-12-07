import type { HTMLAttributes, ReactNode } from "react";
import { courseCode, credits, fmtHours, titleCase } from "./format";
import { STATUS_LABEL, type Item } from "./planning";

/**
 * One course. `detail` is the second line's context: the semester on the section side,
 * the requirement section on the semester side.
 */
export function CourseRow({
  it, detail, extra, dragProps,
}: {
  it: Item;
  detail: string;
  extra?: ReactNode;
  dragProps?: HTMLAttributes<HTMLDivElement> & { draggable?: boolean };
}) {
  const c = it.course;
  const meta = [
    `${fmtHours(credits(c))} cr`,
    detail,
    c.grade && `Grade ${c.grade}`,
    c.fulfilledBy[0] && `${c.fulfilledBy[0].kind}${c.fulfilledBy[0].source ? `: ${titleCase(c.fulfilledBy[0].source)}` : ""}`,
  ].filter(Boolean);

  return (
    <div className={`row ${c.status} ${it.movable ? "movable" : ""} ${it.moved ? "moved" : ""}`} {...dragProps}>
      {it.movable && <span className="grip" aria-hidden>⋮⋮</span>}
      <div className="row-body">
        <div className="row-title">
          <span className="code">{courseCode(c)}</span>
          <span className="name">{titleCase(c.title)}</span>
          {it.moved && <span className="tag moved-tag" title="Moved from the portal's plan (not saved)">moved</span>}
        </div>
        <div className="row-meta">{meta.join(" · ")}</div>
        {c.notes.map((n, i) => <div key={i} className="row-note">{n}</div>)}
      </div>
      {extra}
      <span className={`pill ${c.status}`}>{STATUS_LABEL[c.status]}</span>
    </div>
  );
}
