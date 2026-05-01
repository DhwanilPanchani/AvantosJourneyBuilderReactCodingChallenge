import type { ActionBlueprintGraph, BlueprintNode, FormSchema } from "../types";

/**
 * Resolve the form schema attached to a blueprint node.
 *
 * The blueprint links a node to a form via `data.component_id`. Centralising
 * this lookup means the panel, modal, and data sources all agree on how to
 * find a form — and a future schema change (e.g. a new linkage field) is a
 * one-line edit.
 */
export function findFormForNode(
  graph: ActionBlueprintGraph,
  node: BlueprintNode | undefined,
): FormSchema | undefined {
  if (!node) return undefined;
  return graph.forms.find((f) => f.id === node.data.component_id);
}

export function findFormForNodeId(
  graph: ActionBlueprintGraph,
  nodeId: string,
): { node: BlueprintNode; form: FormSchema } | undefined {
  const node = graph.nodes.find((n) => n.id === nodeId);
  const form = findFormForNode(graph, node);
  if (!node || !form) return undefined;
  return { node, form };
}
