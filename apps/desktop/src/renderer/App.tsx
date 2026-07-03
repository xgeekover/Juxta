import { DiffView } from "./components/DiffView";
import { EditorPane } from "./components/EditorPane";
import { OptionsPanel } from "./components/OptionsPanel";
import { Toolbar } from "./components/Toolbar";
import { useStore } from "./store";

export function App() {
  const convertError = useStore((s) => s.convertError);

  return (
    <div className="flex h-full flex-col">
      <Toolbar />
      <OptionsPanel />
      {convertError && (
        <div
          className="px-4 py-1.5 text-xs"
          style={{
            color: "var(--k-removed)",
            background: "color-mix(in srgb, var(--k-removed) 12%, transparent)",
          }}
        >
          ⚠ {convertError}
        </div>
      )}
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
