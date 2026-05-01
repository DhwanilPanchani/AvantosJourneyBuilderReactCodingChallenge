import { describe, it, expect, beforeEach } from "vitest";
import { buildDagIndex } from "../dag/graph";
import { makeFixtureGraph } from "../test/fixtures";
import {
  dataSourceRegistry,
  registerDataSource,
  type PrefillContext,
  type PrefillDataSource,
} from "./dataSource";
import {
  directDependencySource,
  transitiveDependencySource,
} from "./sources/formFieldSource";
import { globalDataSource } from "./sources/globalSource";

const fresh = (): PrefillContext => {
  const g = makeFixtureGraph();
  return {
    graph: g,
    dag: buildDagIndex(g.nodes, g.edges),
    targetNodeId: "nD",
    targetFieldKey: "email",
    targetFieldSchema: { type: "string" },
  };
};

describe("DataSource registry", () => {
  beforeEach(() => {
    // Reset registry between tests by unregistering everything.
    for (const s of [...dataSourceRegistry.list()]) {
      dataSourceRegistry.unregister(s.id);
    }
  });

  it("returns options grouped per registered source, in order", () => {
    registerDataSource(directDependencySource);
    registerDataSource(transitiveDependencySource);
    registerDataSource(globalDataSource);

    const ctx = fresh();
    const groups = dataSourceRegistry.collect(ctx);
    expect(groups.map((g) => g.source.id)).toEqual([
      "direct-dependency",
      "transitive-dependency",
      "global",
    ]);
  });

  it("direct source surfaces only direct parent form fields", () => {
    registerDataSource(directDependencySource);
    const [{ options }] = dataSourceRegistry.collect(fresh());
    // Form D's direct parent is Form B with 3 fields.
    expect(options.map((o) => o.label).sort()).toEqual([
      "dynamic_checkbox_group",
      "dynamic_object",
      "email",
    ]);
    expect(options.every((o) => o.group === "Form B")).toBe(true);
  });

  it("transitive source surfaces only ancestor (non-direct) fields", () => {
    registerDataSource(transitiveDependencySource);
    const [{ options }] = dataSourceRegistry.collect(fresh());
    // For D, only Form A is a transitive (non-direct) ancestor.
    expect(options.map((o) => o.label).sort()).toEqual(["email", "name"]);
    expect(options.every((o) => o.group === "Form A")).toBe(true);
  });

  it("global source returns globals regardless of target", () => {
    registerDataSource(globalDataSource);
    const [{ options }] = dataSourceRegistry.collect(fresh());
    expect(options.length).toBeGreaterThan(0);
    expect(options[0].payload).toMatchObject({ kind: "global" });
  });

  it("supports plugging in a brand-new source with zero changes elsewhere", () => {
    const customSource: PrefillDataSource = {
      id: "custom",
      label: "Custom",
      getOptions: () => [
        { id: "x", label: "x-val", payload: { kind: "custom", v: 1 } },
      ],
      resolve: (payload) => ({ value: payload, display: "custom" }),
    };
    registerDataSource(customSource);
    const groups = dataSourceRegistry.collect(fresh());
    const custom = groups.find((g) => g.source.id === "custom");
    expect(custom).toBeDefined();
    expect(custom!.options[0].payload).toEqual({ kind: "custom", v: 1 });
  });

  it("rejects duplicate source ids", () => {
    registerDataSource(globalDataSource);
    expect(() => registerDataSource(globalDataSource)).toThrow();
  });
});

describe("DataSource.resolve", () => {
  beforeEach(() => {
    for (const s of [...dataSourceRegistry.list()]) {
      dataSourceRegistry.unregister(s.id);
    }
    registerDataSource(directDependencySource);
    registerDataSource(transitiveDependencySource);
    registerDataSource(globalDataSource);
  });

  it("form-field source resolves a stored payload to a display + reference", () => {
    const ctx = fresh();
    const resolved = dataSourceRegistry.resolveMapping(
      {
        sourceId: "direct-dependency",
        payload: { kind: "form-field", nodeId: "nB", fieldKey: "email" },
      },
      ctx,
    );
    expect(resolved?.display).toBe("Form B.email");
    expect(resolved?.value).toEqual({ nodeId: "nB", fieldKey: "email" });
  });

  it("form-field source returns undefined when the upstream field is gone", () => {
    const ctx = fresh();
    const resolved = dataSourceRegistry.resolveMapping(
      {
        sourceId: "direct-dependency",
        payload: { kind: "form-field", nodeId: "nB", fieldKey: "ghost" },
      },
      ctx,
    );
    expect(resolved).toBeUndefined();
  });

  it("global source resolves to its static value", () => {
    const ctx = fresh();
    const resolved = dataSourceRegistry.resolveMapping(
      {
        sourceId: "global",
        payload: { kind: "global", key: "org.name", value: "Avantos" },
      },
      ctx,
    );
    expect(resolved).toEqual({ value: "Avantos", display: "org.name" });
  });

  it("returns undefined for an unknown sourceId", () => {
    expect(
      dataSourceRegistry.resolveMapping(
        { sourceId: "missing", payload: {} },
        fresh(),
      ),
    ).toBeUndefined();
  });
});
