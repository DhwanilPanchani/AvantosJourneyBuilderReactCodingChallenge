import { describe, it, expect } from "vitest";
import { buildDagIndex, directParents, transitiveAncestors } from "./graph";
import { makeFixtureGraph } from "../test/fixtures";

describe("DAG traversal", () => {
  const g = makeFixtureGraph();
  const idx = buildDagIndex(g.nodes, g.edges);

  it("finds direct parents", () => {
    expect(directParents(idx, "nD")).toEqual(["nB"]);
    expect(directParents(idx, "nE")).toEqual(["nC"]);
    expect(directParents(idx, "nA")).toEqual([]);
  });

  it("finds transitive ancestors excluding direct parents", () => {
    // D's direct parent is B; A is reachable via B but is NOT direct.
    expect(transitiveAncestors(idx, "nD")).toEqual(["nA"]);
    expect(transitiveAncestors(idx, "nE")).toEqual(["nA"]);
    expect(transitiveAncestors(idx, "nA")).toEqual([]);
  });

  it("does not include the node itself", () => {
    expect(transitiveAncestors(idx, "nD")).not.toContain("nD");
  });
});
