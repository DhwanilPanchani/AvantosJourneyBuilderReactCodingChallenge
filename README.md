# Journey Builder — Prefill UI

A small React + TypeScript app that hits Avantos' `action-blueprint-graph-get`
endpoint, renders the forms in the blueprint, and lets a user view / edit /
clear prefill mappings for each form's fields.

The challenge brief lives in `docs/` (or your invitation email). The DAG used
for testing matches the brief:

```
       ┌──> Form B ──> Form D
Form A ┤
       └──> Form C ──> Form E
```

## Running locally

### 1. Start the mock server

The app talks to the Avantos mock server from
[mosaic-avantos/frontendchallengeserver](https://github.com/mosaic-avantos/frontendchallengeserver).
Clone it in a sibling directory and follow its README — typically:

```bash
git clone https://github.com/mosaic-avantos/frontendchallengeserver
cd frontendchallengeserver
npm install
npm start          # serves on http://localhost:3000
```

### 2. Configure & run this app

```bash
cp .env.example .env   # adjust if your mock server uses a different host
npm install
npm run dev            # http://localhost:5173
```

`.env` defaults:

| Var | Default | Notes |
|-----|---------|-------|
| `VITE_API_BASE_URL` | `http://localhost:3000` | Mock server origin |
| `VITE_TENANT_ID`    | `123`                   | Path param |
| `VITE_BLUEPRINT_ID` | `bp_456`                | Path param |

The app calls `GET ${VITE_API_BASE_URL}/api/v1/${VITE_TENANT_ID}/actions/blueprints/${VITE_BLUEPRINT_ID}/graph`.

### Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Type-check + production build |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Watch mode |

## What the UI does

1. Fetches the blueprint graph on load.
2. Lists every form node in a sidebar; clicking one opens its prefill panel.
3. Each field row shows its current mapping (e.g. `email: Form A.email`) and
   a `×` to clear it.
4. Clicking an unmapped field opens the **"Select data element to map"**
   modal. The modal lists every registered data source; expanding a source
   shows its options grouped by upstream form (or property bucket).

## Architecture

```
src/
  api/              fetch wrapper for the blueprint endpoint
  dag/              pure DAG traversal (parents, transitive ancestors)
  domain/           domain helpers (find the form schema for a node)
  prefill/
    dataSource.ts   PrefillDataSource interface + registry
    sources/        built-in sources (form fields + globals)
  state/            in-memory prefill store (useSyncExternalStore)
  components/       FormList, PrefillPanel, PrefillModal
  test/             shared fixtures + jest-dom setup
```

### Why these boundaries

- **`dag/`** is a pure module — given nodes & edges it answers "who are my
  parents / ancestors". Nothing in it knows about forms or prefill.
- **`domain/`** holds the small "node ↔ form" lookup so panel, modal, and
  data sources don't all reinvent it.
- **`prefill/`** is the extensibility seam. The registry holds an ordered
  list of `PrefillDataSource`s; the modal renders them generically.
- **`state/`** is a deliberately tiny store — swap it for a server-backed
  store without touching React code.

## Extending with a new data source

The brief calls out that *"any combination of these data sources can be used
without code changes, and new sources should be easy to add."* Concretely:

### 1. Implement `PrefillDataSource`

```ts
// src/prefill/sources/myFancySource.ts
import type { PrefillDataSource } from "../dataSource";

interface MyPayload { kind: "fancy"; recordId: string }
const isMyPayload = (p: unknown): p is MyPayload =>
  typeof p === "object" && p !== null && (p as any).kind === "fancy";

export const myFancySource: PrefillDataSource = {
  id: "fancy",                       // stable, persisted on mappings
  label: "Fancy data",               // shown as a section header

  getOptions(ctx) {
    // return PrefillOption[] for the modal. ctx gives you the graph,
    // the DAG, and the target node + field. Return [] when not applicable.
    return [
      {
        id: "fancy:42",
        label: "Record 42",
        group: "Fancy records",
        payload: { kind: "fancy", recordId: "42" } satisfies MyPayload,
      },
    ];
  },

  resolve(payload, ctx) {
    // Round-trip a stored mapping back to a runtime value + display string.
    // Return undefined if the payload is no longer valid.
    if (!isMyPayload(payload)) return undefined;
    return { value: lookup(payload.recordId), display: `Record ${payload.recordId}` };
  },
};
```

### 2. Register it once at app boot

```ts
// src/prefill/sources/index.ts
import { myFancySource } from "./myFancySource";
// ...
registerDataSource(myFancySource);
```

That's it. No changes to the modal, the panel, the store, or any other
source. The modal renders the new source generically; the registry uses
`resolve` to evaluate stored mappings at runtime.

### Contract summary

| Method | Purpose |
|---|---|
| `id` | Stable identifier persisted on every mapping that came from this source. |
| `label` | Section header shown in the picker. |
| `getOptions(ctx)` | Produce selectable options for the current target field. Empty array hides the section. |
| `resolve(payload, ctx)` | Evaluate a stored payload to a `{ value, display }` pair. Return `undefined` for broken / stale mappings. |

The storage layer (`prefillStore`) is intentionally source-agnostic — it
only ever stores `{ sourceId, sourceLabel, payload: unknown }`. The source
itself is the only thing that ever interprets `payload`.

## Testing

The suite is intentionally focused on the parts that are easy to break:

| File | Covers |
|---|---|
| `src/dag/graph.test.ts` | Direct parents, transitive ancestors, no-self / no-cycle |
| `src/domain/forms.test.ts` | Node ↔ form lookup + form-node guard |
| `src/prefill/dataSource.test.ts` | Registry order, per-source options, plug-in a brand-new source, `resolve` round-trip, unknown-source handling |
| `src/state/prefillStore.test.ts` | Set / clear / subscribe |
| `src/components/PrefillPanel.test.tsx` | Full UI flow: open modal → pick a Form B field → mapping persists → `×` clears it |

```bash
npm test
```

## Decisions worth flagging

- **Global data is stubbed.** The brief explicitly allows this. `globalSource.ts`
  has a `GLOBALS` array — replace it with a fetch when the API exists; nothing
  else changes.
- **In-memory prefill store.** The brief doesn't ask for persistence. The store
  uses `useSyncExternalStore` so swapping in a server-backed implementation is a
  drop-in change behind the same hook (`usePrefills`).
- **`payload` is `unknown` on purpose.** It keeps the storage layer and the
  modal source-agnostic; only the source that produced an option ever
  interprets its payload (via `resolve`).
- **Node `type` is left open (`"form" | (string & {})`).** The blueprint API
  may add non-form node kinds later. `isFormNode` is the only narrowing
  primitive the rest of the app uses.
