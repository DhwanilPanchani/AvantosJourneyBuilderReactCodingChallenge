import type { ActionBlueprintGraph, FieldSchemaProperty } from "../types";
import type { DagIndex } from "../dag/graph";

/**
 * Context handed to every DataSource when the prefill modal opens. It's the
 * ONLY thing a source gets — keep it complete enough that new sources never
 * have to reach into globals.
 */
export interface PrefillContext {
  graph: ActionBlueprintGraph;
  dag: DagIndex;
  /** The form node currently being configured. */
  targetNodeId: string;
  /** The target field on that form. */
  targetFieldKey: string;
  targetFieldSchema: FieldSchemaProperty | undefined;
}

/**
 * One selectable item inside a source's group in the modal.
 *
 * `payload` is opaque to the registry/UI — only the source that emitted the
 * option ever interprets it (via `resolve` if needed). This is what lets us
 * add new sources without touching the storage layer.
 */
export interface PrefillOption {
  /** Stable id within the source — used as React key + dedupe. */
  id: string;
  /** What the user sees in the picker. */
  label: string;
  /** Optional sub-label (e.g. parent group name). */
  group?: string;
  /** Source-specific reference data. Stored verbatim on the mapping. */
  payload: unknown;
}

/**
 * Result of resolving a stored mapping to a runtime value.
 *
 * `value` is what the form runtime would actually inject. `display` is what
 * the UI shows when describing the mapping (the chip text in the panel).
 */
export interface ResolvedPrefill {
  value: unknown;
  display: string;
}

/**
 * A pluggable provider of prefill options.
 *
 * To add a new data source: implement this interface and register it via
 * `registerDataSource`. No other code changes required — the modal renders
 * sources generically and `resolve` lets a runtime evaluate stored mappings
 * without the storage layer ever knowing what's inside `payload`.
 */
export interface PrefillDataSource {
  /** Stable identifier persisted on mappings. */
  readonly id: string;
  /** Section header in the picker (e.g. "Form B", "Action Properties"). */
  readonly label: string;
  /**
   * Returns the options this source contributes, given the current context.
   * Sources that aren't applicable (e.g. "direct dependency" with no
   * parents) should return an empty array — the UI hides empty sections.
   */
  getOptions(ctx: PrefillContext): PrefillOption[];
  /**
   * Evaluate a stored payload back into a runtime value + display string.
   * Returns `undefined` if the payload no longer resolves (e.g. the upstream
   * field was deleted) — callers can then surface a "broken mapping" state.
   */
  resolve(payload: unknown, ctx: PrefillContext): ResolvedPrefill | undefined;
}

// ---------------------------------------------------------------------------

class DataSourceRegistry {
  private sources: PrefillDataSource[] = [];

  register(source: PrefillDataSource): void {
    if (this.sources.some((s) => s.id === source.id)) {
      throw new Error(`DataSource "${source.id}" already registered`);
    }
    this.sources.push(source);
  }

  unregister(id: string): void {
    this.sources = this.sources.filter((s) => s.id !== id);
  }

  list(): readonly PrefillDataSource[] {
    return this.sources;
  }

  get(id: string): PrefillDataSource | undefined {
    return this.sources.find((s) => s.id === id);
  }

  /**
   * Resolve a stored mapping back to a runtime value via its originating
   * source. Returns `undefined` if the source is no longer registered or
   * the payload no longer resolves.
   */
  resolveMapping(
    mapping: { sourceId: string; payload: unknown },
    ctx: PrefillContext,
  ): ResolvedPrefill | undefined {
    return this.get(mapping.sourceId)?.resolve(mapping.payload, ctx);
  }

  /** Returns options grouped by source, in registration order. */
  collect(ctx: PrefillContext): Array<{
    source: PrefillDataSource;
    options: PrefillOption[];
  }> {
    return this.sources.map((source) => ({
      source,
      options: source.getOptions(ctx),
    }));
  }
}

export const dataSourceRegistry = new DataSourceRegistry();

export function registerDataSource(source: PrefillDataSource): void {
  dataSourceRegistry.register(source);
}
