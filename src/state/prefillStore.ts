import { useSyncExternalStore } from "react";
import type { PrefillMapping, PrefillState } from "../types";

type Listener = () => void;

/**
 * Tiny store for prefill mappings. Per challenge scope, persistence is
 * in-memory only — swap this for a server-backed store without changing
 * the React-facing API.
 */
class PrefillStore {
  private state: PrefillState = {};
  private listeners = new Set<Listener>();

  getSnapshot = (): PrefillState => this.state;

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  set(nodeId: string, fieldKey: string, mapping: PrefillMapping): void {
    this.state = {
      ...this.state,
      [nodeId]: { ...(this.state[nodeId] ?? {}), [fieldKey]: mapping },
    };
    this.emit();
  }

  clear(nodeId: string, fieldKey: string): void {
    const node = this.state[nodeId];
    if (!node || !node[fieldKey]) return;
    const { [fieldKey]: _drop, ...rest } = node;
    void _drop;
    this.state = { ...this.state, [nodeId]: rest };
    this.emit();
  }

  /** Test/reset hook. */
  reset(): void {
    this.state = {};
    this.emit();
  }

  private emit() {
    for (const l of this.listeners) l();
  }
}

export const prefillStore = new PrefillStore();

export function usePrefills(): PrefillState {
  return useSyncExternalStore(prefillStore.subscribe, prefillStore.getSnapshot);
}
