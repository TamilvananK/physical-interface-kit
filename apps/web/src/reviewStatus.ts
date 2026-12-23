import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import index from "../../../registry/reviews/index.json";
type ReviewRecord = {
  status: string;
  reviewer?: string;
  date?: string;
  checkedOn?: string;
  scope?: string;
  summary?: string;
};
const reviews: Readonly<Record<string, ReviewRecord>> = index;

/** The human review bound to this digest, if it admits the package. */
export function reviewRecord({ digest }: Pick<Entry, "digest">) {
  const record = reviews[digest];
  return record && (record.status === "source-reviewed" || record.status === "device-tested")
    ? record
    : undefined;
}

export function reviewStatus({
  manifest,
  digest,
}: Pick<Entry, "manifest" | "digest">): Entry["status"] {
  const status = reviews[digest]?.status;
  if (status === "withdrawn") return status;
  if (manifest.device.category === "demo") return "demo";
  return status === "source-reviewed" || status === "device-tested"
    ? status
    : "unreviewed";
}
