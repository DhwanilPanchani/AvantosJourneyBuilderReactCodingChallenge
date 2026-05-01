import { describe, it, expect, beforeEach } from "vitest";
import { prefillStore } from "./prefillStore";

describe("prefillStore", () => {
  beforeEach(() => prefillStore.reset());

  it("sets and reads a mapping", () => {
    prefillStore.set("nD", "email", {
      sourceId: "direct-dependency",
      sourceLabel: "Form B · email",
      payload: { kind: "form-field", nodeId: "nB", fieldKey: "email" },
    });
    const snap = prefillStore.getSnapshot();
    expect(snap.nD?.email?.sourceId).toBe("direct-dependency");
  });

  it("clears a mapping", () => {
    prefillStore.set("nD", "email", {
      sourceId: "global",
      sourceLabel: "x",
      payload: null,
    });
    prefillStore.clear("nD", "email");
    expect(prefillStore.getSnapshot().nD?.email).toBeUndefined();
  });

  it("notifies subscribers on change", () => {
    let calls = 0;
    const unsub = prefillStore.subscribe(() => {
      calls += 1;
    });
    prefillStore.set("n", "f", { sourceId: "s", sourceLabel: "l", payload: 1 });
    prefillStore.clear("n", "f");
    unsub();
    expect(calls).toBe(2);
  });
});
