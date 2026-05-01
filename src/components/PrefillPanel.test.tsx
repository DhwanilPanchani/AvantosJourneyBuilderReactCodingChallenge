import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PrefillPanel } from "./PrefillPanel";
import { buildDagIndex } from "../dag/graph";
import { makeFixtureGraph } from "../test/fixtures";
import { prefillStore } from "../state/prefillStore";
import {
  dataSourceRegistry,
  registerDataSource,
} from "../prefill/dataSource";
import {
  directDependencySource,
  transitiveDependencySource,
} from "../prefill/sources/formFieldSource";
import { globalDataSource } from "../prefill/sources/globalSource";

beforeEach(() => {
  prefillStore.reset();
  for (const s of [...dataSourceRegistry.list()]) {
    dataSourceRegistry.unregister(s.id);
  }
  registerDataSource(directDependencySource);
  registerDataSource(transitiveDependencySource);
  registerDataSource(globalDataSource);
});

describe("PrefillPanel", () => {
  const graph = makeFixtureGraph();
  const dag = buildDagIndex(graph.nodes, graph.edges);

  it("renders all fields for the selected form", () => {
    render(<PrefillPanel graph={graph} dag={dag} nodeId="nD" />);
    expect(screen.getByText("dynamic_checkbox_group")).toBeInTheDocument();
    expect(screen.getByText("dynamic_object")).toBeInTheDocument();
    expect(screen.getByText("email")).toBeInTheDocument();
  });

  it("opens modal, picks a source field, persists mapping, and clears it", async () => {
    const user = userEvent.setup();
    render(<PrefillPanel graph={graph} dag={dag} nodeId="nD" />);

    await user.click(screen.getByRole("button", { name: /^email$/ }));

    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: /Direct dependencies/ }),
    );
    const emailOption = within(dialog).getAllByRole("button", {
      name: "email",
    })[0];
    await user.click(emailOption);
    await user.click(within(dialog).getByRole("button", { name: "SELECT" }));

    const snap = prefillStore.getSnapshot();
    expect(snap.nD?.email?.sourceId).toBe("direct-dependency");

    const clearBtn = screen.getByRole("button", {
      name: /Clear prefill for email/,
    });
    await user.click(clearBtn);
    expect(prefillStore.getSnapshot().nD?.email).toBeUndefined();
  });
});
