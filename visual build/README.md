# Better Degree

A Chrome extension built with React and TypeScript that replaces the OBU INFO portal's Degree plan table with a cleaner dashboard.
It shows overall credit progress, groups courses by degree requirement on the left, and lets you drag and drop planned courses between future semesters on the right


## Setup & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Build the extension:
   ```bash
   npm run build
   ```
3. Load it in Chrome:
   - Open `chrome://extensions` and turn on **Developer mode** (top right).
   - Click **Load unpacked** and select the `dist` folder.
   - Navigate to your Degree Plan page on `info.obu.edu`.

### Other Scripts
- `npm run dev` — rebuilds automatically when files change.
- `npm run lint` — runs ESLint.

## Project Structure

- `manifest.json` — Chrome Manifest V3 config targeting `https://obu.edu*`.
- `src/content/index.tsx` — watches the portal page for `table.mainlist` and mounts our React UI inside a Shadow DOM so portal styles don't conflict with ours.
- `src/content/parser.ts` — scrapes the degree plan HTML table (detecting section headers, course rows, transfer credits, and notes by cell count) and calculates credit totals.
- `src/content/pageCleanup.ts` — hides the original portal header and buttons while our view is active.
- `src/content/planning.ts` & `format.ts` — state helpers for tracking dragged courses, semester sorting, and text formatting.
- `src/content/DegreeView.tsx`, `SectionColumn.tsx`, `SemesterColumn.tsx`, `CourseRow.tsx` — React components for the summary cards, section list, and drag-and-drop semester planner.
- `src/content/styles.ts` — CSS injected into the shadow root.

