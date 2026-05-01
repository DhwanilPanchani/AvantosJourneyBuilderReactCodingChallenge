import type { ActionBlueprintGraph } from "../types";

/**
 * The DAG from the challenge brief:
 *
 *        ┌──> Form B ──> Form D
 * Form A ┤
 *        └──> Form C ──> Form E
 */
export function makeFixtureGraph(): ActionBlueprintGraph {
  const form = (id: string, props: string[]) => ({
    id,
    name: id,
    field_schema: {
      type: "object" as const,
      properties: Object.fromEntries(
        props.map((p) => [p, { type: "string", title: p }]),
      ),
    },
  });
  const node = (id: string, name: string, formId: string) => ({
    id,
    type: "form",
    position: { x: 0, y: 0 },
    data: {
      id,
      component_key: id,
      component_type: "form",
      component_id: formId,
      name,
    },
  });
  return {
    id: "bp_test",
    tenant_id: 1,
    name: "Test Blueprint",
    nodes: [
      node("nA", "Form A", "fA"),
      node("nB", "Form B", "fB"),
      node("nC", "Form C", "fC"),
      node("nD", "Form D", "fD"),
      node("nE", "Form E", "fE"),
    ],
    edges: [
      { source: "nA", target: "nB" },
      { source: "nA", target: "nC" },
      { source: "nB", target: "nD" },
      { source: "nC", target: "nE" },
    ],
    forms: [
      form("fA", ["email", "name"]),
      form("fB", ["dynamic_checkbox_group", "dynamic_object", "email"]),
      form("fC", ["foo"]),
      form("fD", ["dynamic_checkbox_group", "dynamic_object", "email"]),
      form("fE", ["bar"]),
    ],
  };
}
