import { useEffect, useMemo, useState } from "react";
import { fetchBlueprintGraph } from "./api/client";
import { isFormNode, type ActionBlueprintGraph } from "./types";
import { buildDagIndex } from "./dag/graph";
import { FormList } from "./components/FormList";
import { PrefillPanel } from "./components/PrefillPanel";
import { registerBuiltInDataSources } from "./prefill/sources";

registerBuiltInDataSources();

export function App() {
  const [graph, setGraph] = useState<ActionBlueprintGraph | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchBlueprintGraph(ctrl.signal)
      .then((g) => {
        setGraph(g);
        const firstForm = g.nodes.find(isFormNode);
        if (firstForm) setSelected(firstForm.id);
      })
      .catch((e: unknown) => {
        if ((e as { name?: string }).name === "AbortError") return;
        setError(e instanceof Error ? e.message : String(e));
      });
    return () => ctrl.abort();
  }, []);

  const dag = useMemo(
    () => (graph ? buildDagIndex(graph.nodes, graph.edges) : null),
    [graph],
  );

  if (error) {
    return (
      <div className="state error">
        <h1>Failed to load blueprint</h1>
        <p>{error}</p>
        <p className="muted">
          Make sure the mock server is running and <code>VITE_API_BASE_URL</code> is set.
        </p>
      </div>
    );
  }
  if (!graph || !dag) return <div className="state">Loading…</div>;

  return (
    <div className="layout">
      <aside>
        <h1>Forms</h1>
        <FormList graph={graph} selectedNodeId={selected} onSelect={setSelected} />
      </aside>
      <main>
        {selected ? (
          <PrefillPanel graph={graph} dag={dag} nodeId={selected} />
        ) : (
          <p>Select a form on the left.</p>
        )}
      </main>
    </div>
  );
}
