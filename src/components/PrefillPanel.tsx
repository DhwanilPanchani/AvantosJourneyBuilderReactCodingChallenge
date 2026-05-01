import { useState } from "react";
import type { ActionBlueprintGraph } from "../types";
import type { DagIndex } from "../dag/graph";
import { findFormForNodeId } from "../domain/forms";
import { prefillStore, usePrefills } from "../state/prefillStore";
import { PrefillModal } from "./PrefillModal";

interface Props {
  graph: ActionBlueprintGraph;
  dag: DagIndex;
  nodeId: string;
}

export function PrefillPanel({ graph, dag, nodeId }: Props) {
  const found = findFormForNodeId(graph, nodeId);
  const prefills = usePrefills();
  const nodePrefills = prefills[nodeId] ?? {};
  const [editing, setEditing] = useState<string | null>(null);

  if (!found) {
    return <div className="panel">Form schema not found for this node.</div>;
  }
  const { node, form } = found;

  const fields = Object.keys(form.field_schema.properties);

  return (
    <div className="panel">
      <h2>Prefill</h2>
      <p className="muted">
        Prefill fields for <strong>{node.data.name}</strong>
      </p>
      <ul className="field-list">
        {fields.map((fieldKey) => {
          const mapping = nodePrefills[fieldKey];
          return (
            <li key={fieldKey} className="field-row">
              <button
                type="button"
                className="field-button"
                onClick={() => setEditing(fieldKey)}
              >
                <span className="field-key">{fieldKey}</span>
                {mapping ? (
                  <span className="field-mapping">: {mapping.sourceLabel}</span>
                ) : null}
              </button>
              {mapping && (
                <button
                  type="button"
                  className="clear"
                  aria-label={`Clear prefill for ${fieldKey}`}
                  onClick={() => prefillStore.clear(nodeId, fieldKey)}
                >
                  ×
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {editing && (
        <PrefillModal
          graph={graph}
          dag={dag}
          targetNodeId={nodeId}
          targetFieldKey={editing}
          onClose={() => setEditing(null)}
          onSelect={(mapping) => {
            prefillStore.set(nodeId, editing, mapping);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
