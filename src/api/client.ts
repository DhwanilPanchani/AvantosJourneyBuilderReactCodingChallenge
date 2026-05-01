import type { ActionBlueprintGraph } from "../types";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";
const TENANT_ID = import.meta.env.VITE_TENANT_ID ?? "123";
const BLUEPRINT_ID = import.meta.env.VITE_BLUEPRINT_ID ?? "bp_456";

/**
 * Fetches the action-blueprint graph from the mock server.
 * Endpoint:
 *   GET /api/v1/{tenant_id}/actions/blueprints/{blueprint_id}/graph
 */
export async function fetchBlueprintGraph(
  signal?: AbortSignal,
): Promise<ActionBlueprintGraph> {
  const url = `${BASE_URL}/api/v1/${TENANT_ID}/actions/blueprints/${BLUEPRINT_ID}/graph`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Failed to fetch blueprint: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as ActionBlueprintGraph;
}
