// Domain types for the Avantos action-blueprint-graph response.
// Kept narrow on purpose — only the fields the UI actually consumes.

export interface FieldSchemaProperty {
  type?: string;
  title?: string;
  format?: string;
  [k: string]: unknown;
}

export interface FormSchema {
  id: string;
  name: string;
  field_schema: {
    type: "object";
    properties: Record<string, FieldSchemaProperty>;
    required?: string[];
  };
}

export interface BlueprintNodeData {
  id: string;
  component_key: string;
  component_type: string;
  component_id: string;
  name: string;
  prerequisites?: string[];
  permitted_roles?: string[];
  input_mapping?: Record<string, unknown>;
  sla_duration?: { number: number; unit: string };
  approval_required?: boolean;
}

export const FORM_NODE_TYPE = "form" as const;
export type FormNodeType = typeof FORM_NODE_TYPE;

/**
 * The blueprint API may eventually return non-form node kinds (decision,
 * trigger, etc.). We keep `type` open as a string but expose `FORM_NODE_TYPE`
 * + `isFormNode` so consumers don't sprinkle string literals around.
 */
export interface BlueprintNode {
  id: string;
  type: FormNodeType | (string & {});
  position: { x: number; y: number };
  data: BlueprintNodeData;
}

export function isFormNode(
  node: BlueprintNode,
): node is BlueprintNode & { type: FormNodeType } {
  return node.type === FORM_NODE_TYPE;
}

export interface BlueprintEdge {
  source: string;
  target: string;
}

export interface ActionBlueprintGraph {
  id: string;
  tenant_id: string | number;
  name: string;
  nodes: BlueprintNode[];
  edges: BlueprintEdge[];
  forms: FormSchema[];
}

// ---- Prefill mapping ---------------------------------------------------

/**
 * A single prefill rule: "this target field on this form should be filled
 * from this source". The `source` is opaque to the storage layer — it is
 * interpreted by whichever DataSource produced it.
 */
export interface PrefillMapping {
  sourceId: string; // which DataSource this came from
  sourceLabel: string; // human-readable label for display
  payload: unknown; // source-specific reference (e.g. {nodeId, fieldKey})
}

export type FormPrefills = Record<string, PrefillMapping | undefined>;
// Keyed by nodeId, then by target field name.
export type PrefillState = Record<string, FormPrefills>;
