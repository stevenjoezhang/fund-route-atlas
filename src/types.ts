export interface AtlasNode {
  id: string;
  label: string;
  kind: string;
  jurisdiction: string | null;
  provider_id: string | null;
  source_ids: string[];
}
export interface Source {
  id: string;
  title: string;
  author: string;
  published_date: string | null;
  source_status: string;
  urls: string[];
  files: { path: string; sha256: string }[];
}
export interface Route {
  from_id: string;
  to_id: string;
  operation: string;
  assets: string[];
  rails: string[];
  conditions: Record<string, unknown> | null;
  status: string;
  related_fact_ids: string[];
  chain: string | null;
}
export interface Claim {
  id: string;
  source_id: string;
  subjects: string[];
  kind: "route" | "fact";
  route?: Route;
  fact?: {
    predicate: string;
    value: unknown;
    unit: string | null;
    currency: string | null;
    conditions: Record<string, unknown> | null;
  };
  observation_text: string;
  verbatim: string | null;
  extraction_confidence: string;
  verification: { status: string };
  valid_from: string | null;
  valid_until: string | null;
}
export interface Atlas {
  schema_version: string;
  recorded_at: string;
  nodes: AtlasNode[];
  sources: Source[];
  claims: Claim[];
  groups: {
    id: string;
    node_id: string;
    members: string[];
    source_ids: string[];
  }[];
  issues: {
    id: string;
    source_id: string;
    claim_ids: string[];
    description: string;
  }[];
}
export interface TransferEdge {
  id: string;
  from: string;
  to: string;
  operation: string;
  status: string;
  claims: Claim[];
  sourceIds: string[];
  assets: string[];
  uncertain: boolean;
}
export interface MembershipEdge {
  id: string;
  from: string;
  to: string;
  sourceIds: string[];
}
export interface Projection {
  nodes: AtlasNode[];
  edges: TransferEdge[];
  memberships: MembershipEdge[];
  claimCount: number;
}
export interface Filters {
  sources: string[];
  asset: string;
  search: string;
  focus: string | null;
  memberships: boolean;
}
export type Selection = { kind: "node" | "edge"; id: string } | null;
