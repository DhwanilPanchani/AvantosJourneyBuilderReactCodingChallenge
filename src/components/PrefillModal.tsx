import { useMemo, useState } from "react";
import type { ActionBlueprintGraph, PrefillMapping } from "../types";
import type { DagIndex } from "../dag/graph";
import { findFormForNodeId } from "../domain/forms";
import {
  dataSourceRegistry,
  type PrefillContext,
  type PrefillOption,
  type PrefillDataSource,
} from "../prefill/dataSource";

interface Props {
  graph: ActionBlueprintGraph;
  dag: DagIndex;
  targetNodeId: string;
  targetFieldKey: string;
  onSelect: (mapping: PrefillMapping) => void;
  onClose: () => void;
}

export function PrefillModal({
  graph,
  dag,
  targetNodeId,
  targetFieldKey,
  onSelect,
  onClose,
}: Props) {
  const [openSource, setOpenSource] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState<{
    sourceId: string;
    optionId: string;
  } | null>(null);

  const targetFieldSchema =
    findFormForNodeId(graph, targetNodeId)?.form.field_schema.properties[
      targetFieldKey
    ];

  const groups = useMemo(() => {
    const ctx: PrefillContext = {
      graph,
      dag,
      targetNodeId,
      targetFieldKey,
      targetFieldSchema,
    };
    return dataSourceRegistry
      .collect(ctx)
      .filter((g) => g.options.length > 0);
  }, [graph, dag, targetNodeId, targetFieldKey, targetFieldSchema]);

  const handleSelect = (source: PrefillDataSource, opt: PrefillOption) => {
    onSelect({
      sourceId: source.id,
      sourceLabel: `${source.label} · ${opt.group ?? ""} · ${opt.label}`
        .replace(/ · +/g, " · ")
        .replace(/ · $/, ""),
      payload: opt.payload,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-label="Select data element to map"
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <h2>Select data element to map</h2>
          <button type="button" onClick={onClose} aria-label="Close">×</button>
        </header>
        <div className="modal-body">
          <div className="modal-col">
            <h3>Available data</h3>
            {groups.length === 0 && (
              <p className="empty">No prefill sources available for this field.</p>
            )}
            <ul className="source-list">
              {groups.map(({ source, options }) => {
                const isOpen = openSource === source.id;
                // Group options by their `group` label (e.g. parent form name).
                const byGroup = new Map<string, PrefillOption[]>();
                for (const o of options) {
                  const k = o.group ?? source.label;
                  if (!byGroup.has(k)) byGroup.set(k, []);
                  byGroup.get(k)!.push(o);
                }
                return (
                  <li key={source.id}>
                    <button
                      type="button"
                      className="source-toggle"
                      onClick={() => setOpenSource(isOpen ? null : source.id)}
                      aria-expanded={isOpen}
                    >
                      {isOpen ? "▾" : "▸"} {source.label}
                    </button>
                    {isOpen && (
                      <ul className="option-groups">
                        {[...byGroup.entries()].map(([groupName, opts]) => (
                          <li key={groupName}>
                            <div className="group-name">{groupName}</div>
                            <ul className="options">
                              {opts.map((opt) => {
                                const isHi =
                                  highlighted?.sourceId === source.id &&
                                  highlighted?.optionId === opt.id;
                                return (
                                  <li key={opt.id}>
                                    <button
                                      type="button"
                                      className={isHi ? "option highlight" : "option"}
                                      onClick={() =>
                                        setHighlighted({
                                          sourceId: source.id,
                                          optionId: opt.id,
                                        })
                                      }
                                      onDoubleClick={() => handleSelect(source, opt)}
                                    >
                                      {opt.label}
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <footer>
          <button type="button" onClick={onClose}>CANCEL</button>
          <button
            type="button"
            disabled={!highlighted}
            onClick={() => {
              if (!highlighted) return;
              const grp = groups.find((g) => g.source.id === highlighted.sourceId);
              const opt = grp?.options.find((o) => o.id === highlighted.optionId);
              if (grp && opt) handleSelect(grp.source, opt);
            }}
          >
            SELECT
          </button>
        </footer>
      </div>
    </div>
  );
}
