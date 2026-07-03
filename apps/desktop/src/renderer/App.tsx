import { DiffView } from "./components/DiffView";
import { EditorPane } from "./components/EditorPane";
import { OptionsPanel } from "./components/OptionsPanel";
import { Toolbar } from "./components/Toolbar";

export function App() {
  return (
    <div className="flex h-full flex-col">
      <Toolbar />
      <OptionsPanel />
      <div className="grid min-h-0 flex-1 grid-cols-2">
        <div className="min-h-0 border-gray-200 border-r">
          <EditorPane side="left" />
        </div>
        <div className="min-h-0">
          <EditorPane side="right" />
        </div>
      </div>
      <div className="h-2/5 min-h-0 border-gray-200 border-t">
        <DiffView />
      </div>
    </div>
  );
}
