import { useEffect } from "react";
import { DiffView } from "./components/DiffView";
import { EditorPane } from "./components/EditorPane";
import { OptionsPanel } from "./components/OptionsPanel";
import { Toolbar } from "./components/Toolbar";
import { useStore } from "./store";

export function App() {
  const theme = useStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className="flex h-full flex-col">
      <Toolbar />
      <OptionsPanel />
      <div className="jx-split grid min-h-0 flex-1" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <EditorPane side="left" />
        <EditorPane side="right" />
      </div>
      <div className="jx-diff min-h-0" style={{ height: "42%" }}>
        <DiffView />
      </div>
    </div>
  );
}
