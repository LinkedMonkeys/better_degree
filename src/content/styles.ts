// Styles for the injected view. They live inside a shadow root, so the portal's
// CSS can't leak in and ours can't leak out.
export const styles = `
:host { all: initial; display: block; }
* { box-sizing: border-box; }
.bd {
  --ink: #1f1a24; --muted: #6b6475; --line: #e7e3ec; --bg: #fff; --soft: #f7f5fa; --tint: #f1ebf7;
  --accent: #5b2a86; --accent-2: #7b46ad; --gold: #f2b705;
  --done: #2e9e5b; --doing: #e0a100; --plan: #6d9de0; --none: #e4dfea;
  font: 14px/1.45 system-ui, "Segoe UI", Roboto, sans-serif;
  color: var(--ink); text-align: left;
  margin: 12px 0 24px;
}
h1, h2, h3, h4, p { margin: 0; }
.muted { color: var(--muted); }
.small { font-size: 12.5px; }
button { font: inherit; cursor: pointer; }
input[type=search] {
  font: inherit; width: 100%; border: 1px solid var(--line); border-radius: 8px; padding: 8px 12px; background: #fff;
}
input[type=search]:focus { outline: 2px solid var(--accent-2); outline-offset: -1px; }

/* Header */
.hero {
  display: flex; justify-content: space-between; align-items: flex-start; gap: 20px;
  background: linear-gradient(135deg, var(--accent) 0%, #3d1a5e 100%); color: #fff;
  border-radius: 14px; padding: 22px 24px;
}
.hero .muted { color: #e2d6ee; }
.eyebrow { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--gold); font-weight: 700; margin-bottom: 4px; }
.hero h1 { font-size: 24px; font-weight: 700; margin-bottom: 2px; }
.majors { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
.chip { background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25); border-radius: 999px; padding: 2px 10px; font-size: 12.5px; }
.hero .btn.ghost { color: #fff; border-color: rgba(255,255,255,.4); background: transparent; white-space: nowrap; }
.hero .btn.ghost:hover { background: rgba(255,255,255,.1); }

/* Summary cards */
.summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-top: 14px; }
.summary-card {
  display: flex; flex-direction: column; gap: 2px; background: var(--bg);
  border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; border-top: 4px solid var(--accent);
}
.summary-card.done { border-top-color: var(--done); }
.summary-card.left { border-top-color: var(--plan); }
.summary-card.next { border-top-color: var(--gold); }
.summary-card .label { font-size: 12px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; }
.summary-card .value { font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums; }
.summary-card .sub { font-size: 12.5px; color: var(--muted); }

.bar { display: flex; height: 8px; border-radius: 999px; background: var(--none); overflow: hidden; margin: 14px 0 4px; }
.seg.completed { background: var(--done); }
.seg.in-progress { background: var(--doing); }
.seg.planned { background: var(--plan); }

/* Buttons & small bits */
.btn {
  border: 1px solid var(--accent); background: var(--accent); color: #fff;
  border-radius: 8px; padding: 7px 14px; font-weight: 600; font-size: 13px;
}
.btn:hover { background: var(--accent-2); }
.btn.ghost { background: #fff; color: var(--accent); border-color: var(--line); }
.btn.ghost:hover { background: var(--tint); }
.btn.small { padding: 4px 10px; font-size: 12px; }
.empty { color: var(--muted); font-size: 12.5px; text-align: center; padding: 14px 8px; margin: 0; }
.tag { font-size: 10.5px; font-weight: 700; border-radius: 4px; padding: 0 5px; text-transform: uppercase; letter-spacing: .04em; }
.tag.now { background: var(--doing); color: #fff; margin-left: 8px; vertical-align: 1px; }
.tag.moved-tag { background: var(--tint); color: var(--accent); }
.pill { font-size: 11px; padding: 2px 8px; border-radius: 999px; white-space: nowrap; font-weight: 600; flex: none; }
.pill.completed { background: #e3f4ea; color: #1e6e3e; }
.pill.in-progress { background: #fdf1cf; color: #7a5800; }
.pill.planned { background: #e4eefb; color: #2b5797; }
.pill.unplanned, .pill.waived { background: #f1eef4; color: var(--muted); }

/* Two halves */
.columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 16px; align-items: start; }
/* Each half is a fixed-height panel that scrolls on its own; the title stays put. */
.col-panel {
  min-width: 0; background: var(--bg); border: 1px solid var(--line); border-radius: 12px;
  display: flex; flex-direction: column; overflow: hidden;
  height: max(420px, calc(100vh - 32px)); position: sticky; top: 16px;
}
.col-title {
  display: flex; justify-content: space-between; align-items: baseline; gap: 10px; flex-wrap: wrap;
  padding: 14px 16px 12px; border-bottom: 1px solid var(--line); flex: none;
}
.col-scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 0 12px 12px; }
.col-title h2 { font-size: 18px; font-weight: 700; }

/* Groups (sections on the left, semesters on the right) */
.group { border: 1px solid var(--line); border-radius: 10px; margin-top: 10px; background: var(--bg); overflow: hidden; }
.group > summary, .group-head {
  display: flex; justify-content: space-between; align-items: center; gap: 10px;
  padding: 9px 12px; background: var(--soft); cursor: pointer; list-style: none;
}
.group-head { cursor: default; }
.group > summary::-webkit-details-marker { display: none; }
.group > summary::before { content: "▸"; color: var(--muted); font-size: 11px; transition: transform .15s; }
.group[open] > summary::before { transform: rotate(90deg); }
.group-name { flex: 1; font-weight: 650; font-size: 14px; }
.group-meta { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.group-meta.warn { color: #b5470b; font-weight: 600; }
.mini-bar { display: inline-flex; width: 60px; height: 5px; border-radius: 999px; background: var(--none); overflow: hidden; }
.rows { display: flex; flex-direction: column; gap: 6px; padding: 8px; }

.term.past > summary { background: #fafafa; }
.term.current > summary { background: #fdf6e1; }
.term.future > summary { background: #eef4fc; }
/* Unplanned: pinned to the top of the right half, kept compact (about two courses tall, then scrolls). */
.group.unplanned { border-color: #cdbfe0; position: sticky; top: 0; z-index: 2; box-shadow: 0 4px 14px rgba(60, 20, 90, .08); }
.group.unplanned .group-head { background: var(--tint); padding: 5px 10px; }
.group.unplanned .group-name { font-size: 13px; }
.group.unplanned .rows { max-height: 104px; overflow-y: auto; padding: 5px; gap: 4px; }
.group.unplanned .row { padding: 4px 8px; }
.group.unplanned .row-note { display: none; }
.group.unplanned .empty { padding: 6px; font-size: 12px; }

/* Drop targets */
.is-dragging .drop-zone { border-style: dashed; border-color: var(--accent-2); }
.drop-zone.drop { background: var(--tint); box-shadow: 0 0 0 2px var(--accent-2); }
.add-term { margin-top: 10px; width: 100%; border-style: dashed; }

/* Course rows */
.row {
  display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 8px;
  background: var(--bg); border: 1px solid var(--line); border-left: 4px solid var(--none);
}
.row.completed { border-left-color: var(--done); }
.row.in-progress { border-left-color: var(--doing); }
.row.planned { border-left-color: var(--plan); }
.row.waived { opacity: .55; }
.row.movable { cursor: grab; }
.row.movable:hover { box-shadow: 0 2px 8px rgba(60, 20, 90, .1); }
.row.movable:active { cursor: grabbing; }
.row.moved { background: #faf7fd; }
.grip { color: #c3bacd; font-size: 12px; letter-spacing: -2px; user-select: none; }
.row-body { flex: 1; min-width: 0; }
.row-title { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; }
.code { font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; color: var(--accent); font-weight: 600; white-space: nowrap; }
.name { font-weight: 600; }
.row-meta { font-size: 12px; color: var(--muted); }
.row-note { font-size: 11.5px; color: var(--muted); font-style: italic; }
.move-select {
  font: inherit; font-size: 12px; border: 1px solid var(--line); border-radius: 6px; padding: 2px 4px;
  background: #fff; color: var(--ink); max-width: 120px;
}

@media (max-width: 900px) {
  .summary, .columns { grid-template-columns: 1fr; }
  .col-panel { height: 75vh; position: static; }
}
`;
