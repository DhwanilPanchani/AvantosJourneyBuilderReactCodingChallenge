import type { BlueprintEdge, BlueprintNode } from "../types";

/**
 * An adjacency view of the blueprint DAG. Built once from nodes/edges and
 * shared by everything that needs to ask graph questions (ancestors, etc.).
 */
export interface DagIndex {
  nodes: Map<string, BlueprintNode>;
  /** node id -> direct parent ids (sources of edges pointing INTO this node) */
  parents: Map<string, string[]>;
  /** node id -> direct child ids */
  children: Map<string, string[]>;
}

export function buildDagIndex(
  nodes: BlueprintNode[],
  edges: BlueprintEdge[],
): DagIndex {
  const idx: DagIndex = {
    nodes: new Map(nodes.map((n) => [n.id, n])),
    parents: new Map(),
    children: new Map(),
  };
  for (const n of nodes) {
    idx.parents.set(n.id, []);
    idx.children.set(n.id, []);
  }
  for (const e of edges) {
    idx.children.get(e.source)?.push(e.target);
    idx.parents.get(e.target)?.push(e.source);
  }
  return idx;
}

/** Direct parents of `nodeId`. */
export function directParents(idx: DagIndex, nodeId: string): string[] {
  return idx.parents.get(nodeId) ?? [];
}

/**
 * All transitive ancestors of `nodeId`, EXCLUDING direct parents and the
 * node itself. Order is BFS distance ascending. Cycle-safe (DAG should
 * never cycle, but we guard anyway).
 */
export function transitiveAncestors(
  idx: DagIndex,
  nodeId: string,
): string[] {
  const direct = new Set(directParents(idx, nodeId));
  const seen = new Set<string>([nodeId, ...direct]);
  const out: string[] = [];
  const queue: string[] = [...direct];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const p of directParents(idx, cur)) {
      if (seen.has(p)) continue;
      seen.add(p);
      out.push(p);
      queue.push(p);
    }
  }
  return out;
}
