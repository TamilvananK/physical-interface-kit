export type Code =
  | "E_SCHEMA_VERSION"
  | "E_SCHEMA"
  | "E_REF"
  | "E_BOUNDS"
  | "E_GRAPH_CYCLE"
  | "E_STATE_EDGE"
  | "E_ASSET"
  | "E_LIMIT"
  | "E_LOCALE"
  | "E_SOURCE"
  | "E_REVIEW_DIGEST"
  | "E_DUPLICATE"
  | "E_GRAPH_UNREACHABLE"
  | "E_RISK";
export interface Issue {
  code: Code;
  path: string;
  message: string;
}
