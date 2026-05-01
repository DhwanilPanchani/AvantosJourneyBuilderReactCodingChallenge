import {
  directParents,
  transitiveAncestors,
  type DagIndex,
} from "../../dag/graph";
import { findFormForNodeId } from "../../domain/forms";
import type {
  PrefillContext,
  PrefillDataSource,
  PrefillOption,
} from "../dataSource";

export interface FormFieldPayload {
  kind: "form-field";
  nodeId: string;
  fieldKey: string;
}

export function isFormFieldPayload(p: unknown): p is FormFieldPayload {
  return (
    typeof p === "object" &&
    p !== null &&
    (p as { kind?: unknown }).kind === "form-field"
  );
}

function optionsForNode(
  graph: PrefillContext["graph"],
  nodeId: string,
): PrefillOption[] {
  const found = findFormForNodeId(graph, nodeId);
  if (!found) return [];
  const { node, form } = found;
  const props = form.field_schema.properties ?? {};
  return Object.keys(props).map((fieldKey) => ({
    id: `${nodeId}:${fieldKey}`,
    label: fieldKey,
    group: node.data.name,
    payload: { kind: "form-field", nodeId, fieldKey } satisfies FormFieldPayload,
  }));
}

function makeFormFieldSource(
  id: string,
  label: string,
  pickNodeIds: (dag: DagIndex, targetId: string) => string[],
): PrefillDataSource {
  return {
    id,
    label,
    getOptions(ctx) {
      const ids = pickNodeIds(ctx.dag, ctx.targetNodeId);
      return ids.flatMap((nid) => optionsForNode(ctx.graph, nid));
    },
    resolve(payload, ctx) {
      if (!isFormFieldPayload(payload)) return undefined;
      const found = findFormForNodeId(ctx.graph, payload.nodeId);
      if (!found) return undefined;
      const fieldExists = payload.fieldKey in found.form.field_schema.properties;
      if (!fieldExists) return undefined;
      // The form runtime (out of scope for this challenge) would substitute
      // the live submitted value here. We return a structured reference so
      // callers can display the mapping and a runtime can later resolve it.
      return {
        value: { nodeId: payload.nodeId, fieldKey: payload.fieldKey },
        display: `${found.node.data.name}.${payload.fieldKey}`,
      };
    },
  };
}

/** Source 1: direct parent forms (e.g. Form D → Form B). */
export const directDependencySource = makeFormFieldSource(
  "direct-dependency",
  "Direct dependencies",
  directParents,
);

/** Source 2: transitive ancestor forms (e.g. Form D → Form A through Form B). */
export const transitiveDependencySource = makeFormFieldSource(
  "transitive-dependency",
  "Transitive dependencies",
  transitiveAncestors,
);
