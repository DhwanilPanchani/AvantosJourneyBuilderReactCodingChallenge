import { describe, it, expect } from "vitest";
import { makeFixtureGraph } from "../test/fixtures";
import { findFormForNode, findFormForNodeId } from "./forms";
import { isFormNode } from "../types";

describe("findFormForNode", () => {
  const graph = makeFixtureGraph();

  it("returns the linked form schema by component_id", () => {
    const node = graph.nodes.find((n) => n.id === "nB")!;
    const form = findFormForNode(graph, node);
    expect(form?.id).toBe("fB");
    expect(Object.keys(form!.field_schema.properties)).toContain("email");
  });

  it("returns undefined for an unknown node", () => {
    expect(findFormForNode(graph, undefined)).toBeUndefined();
  });

  it("findFormForNodeId returns both node and form", () => {
    const result = findFormForNodeId(graph, "nD");
    expect(result?.node.id).toBe("nD");
    expect(result?.form.id).toBe("fD");
  });

  it("findFormForNodeId returns undefined for unknown ids", () => {
    expect(findFormForNodeId(graph, "missing")).toBeUndefined();
  });
});

describe("isFormNode", () => {
  it("narrows to form-typed nodes", () => {
    const graph = makeFixtureGraph();
    expect(graph.nodes.every(isFormNode)).toBe(true);
  });
});
