import { createRoot, type Root } from "react-dom/client";
import { DegreeView } from "./DegreeView";
import { hideTopSection, restoreTopSection } from "./pageCleanup";
import { findPlanTable, parseDegreePlan } from "./parser";
import { styles } from "./styles";

// Our UI lives in a shadow root so the portal's CSS and ours don't interfere.
const host = document.createElement("div");
host.id = "better-degree-host";
const shadow = host.attachShadow({ mode: "open" });
const style = document.createElement("style");
style.textContent = styles;
const mountPoint = document.createElement("div");
shadow.append(style, mountPoint);
let root: Root | null = null;

let originalHidden = true;

let lastLog = "";
function log(msg: string, ...data: unknown[]) {
  if (msg === lastLog) return; // the observer re-runs often; don't spam the console
  lastLog = msg;
  console.info(`[Better Degree] ${msg}`, ...data);
}

function render(table: HTMLElement) {
  const plan = parseDegreePlan(document);
  const courses = plan?.sections.reduce((n, s) => n + s.courses.length, 0) ?? 0;
  if (!plan || courses === 0) {
    // Found the table but couldn't read it: leave the portal's page alone.
    log(`Plan table found but no courses parsed on ${location.pathname}`, {
      rows: table.querySelectorAll("tr").length,
      cellCounts: Array.from((table as HTMLTableElement).rows, (r) => r.cells.length).slice(0, 15),
      header: plan && { name: plan.studentName, degree: plan.degree },
    });
    if (host.isConnected) host.remove();
    table.style.display = "";
    restoreTopSection(document);
    return;
  }
  log(`Parsed ${plan.sections.length} sections, ${courses} courses on ${location.pathname}`, plan);

  if (!host.isConnected || host.nextElementSibling !== table) {
    table.before(host);
  }
  table.style.display = originalHidden ? "none" : "";
  hideTopSection(host);

  root ??= createRoot(mountPoint);
  root.render(
    <DegreeView
      plan={plan}
      originalHidden={originalHidden}
      onToggleOriginal={() => {
        originalHidden = !originalHidden;
        render(table);
      }}
    />,
  );
}

let timer: number | undefined;

function check() {
  const table = findPlanTable(document);
  if (table && table.querySelector("tr")) render(table);
  else if (document.querySelector("table.mainlist")) log(`Skipping ${location.pathname}: not a degree plan table`);
}

// The portal loads pages inside an iframe and may swap content in later, so watch for changes.
const observer = new MutationObserver((mutations) => {
  if (mutations.every((m) => host.contains(m.target) || m.target === host)) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(check, 200);
});

observer.observe(document.body, { childList: true, subtree: true });
check();
