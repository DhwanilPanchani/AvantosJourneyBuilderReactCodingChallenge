import { isFormNode, type ActionBlueprintGraph } from "../types";

interface Props {
  graph: ActionBlueprintGraph;
  selectedNodeId: string | null;
  onSelect: (nodeId: string) => void;
}

export function FormList({ graph, selectedNodeId, onSelect }: Props) {
  const formNodes = graph.nodes.filter(isFormNode);
  return (
    <ul className="form-list">
      {formNodes.map((n) => (
        <li key={n.id}>
          <button
            type="button"
            className={n.id === selectedNodeId ? "selected" : ""}
            onClick={() => onSelect(n.id)}
          >
            {n.data.name}
          </button>
        </li>
      ))}
    </ul>
  );
}
