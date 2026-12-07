// Dev preview (`npm run dev`): renders the extension's view from a saved portal page,
// so you can work on the UI without logging in to the portal.
// It auto-loads fixtures/dplan-sample.htm if present, or you can pick a saved .htm file.
import { useEffect, useState } from "react";
import { DegreeView } from "./content/DegreeView";
import { parseDegreePlan, type DegreePlan } from "./content/parser";
import { styles } from "./content/styles";

const parse = (html: string) => parseDegreePlan(new DOMParser().parseFromString(html, "text/html"));

export default function App() {
  const [plan, setPlan] = useState<DegreePlan | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/fixtures/dplan-sample.htm")
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((buf) => setPlan(parse(new TextDecoder("latin1").decode(buf))))
      .catch(() => {});
  }, []);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const p = parse(new TextDecoder("latin1").decode(await file.arrayBuffer()));
    setPlan(p);
    setError(p ? "" : "No degree plan table (table.mainlist) found in that file.");
  };

  return (
    <div style={{ maxWidth: 1100, margin: "24px auto", padding: "0 16px", fontFamily: "system-ui" }}>
      <style>{"body { margin: 0; background: #f4f2f7; color: #1f1a24; }" + styles.replace(":host", ".preview-host")}</style>
      <label>
        Load a saved degree plan page: <input type="file" accept=".htm,.html" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {plan && <DegreeView plan={plan} />}
    </div>
  );
}
