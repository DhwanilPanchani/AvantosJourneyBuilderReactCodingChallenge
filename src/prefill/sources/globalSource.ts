import type { PrefillDataSource, PrefillOption } from "../dataSource";

export interface GlobalPayload {
  kind: "global";
  key: string;
  value: string;
}

function isGlobalPayload(p: unknown): p is GlobalPayload {
  return (
    typeof p === "object" &&
    p !== null &&
    (p as { kind?: unknown }).kind === "global"
  );
}

/**
 * Source 3: global data. Action Properties + Client Organisation Properties
 * are intentionally stubbed — the challenge says we can use whatever globals
 * we like. Replace `GLOBALS` with a real fetch when the API exists.
 */
const GLOBALS: Array<{ group: string; key: string; value: string }> = [
  { group: "Action Properties", key: "action.id", value: "act_123" },
  { group: "Action Properties", key: "action.created_at", value: "2026-01-01" },
  { group: "Client Organisation Properties", key: "org.name", value: "Avantos" },
  { group: "Client Organisation Properties", key: "org.region", value: "us-east-1" },
];

export const globalDataSource: PrefillDataSource = {
  id: "global",
  label: "Global data",
  getOptions(): PrefillOption[] {
    return GLOBALS.map((g) => ({
      id: `global:${g.key}`,
      label: g.key,
      group: g.group,
      payload: { kind: "global", key: g.key, value: g.value } satisfies GlobalPayload,
    }));
  },
  resolve(payload) {
    if (!isGlobalPayload(payload)) return undefined;
    return { value: payload.value, display: payload.key };
  },
};
