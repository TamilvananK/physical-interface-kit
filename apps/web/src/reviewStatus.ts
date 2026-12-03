import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import index from "../../../registry/reviews/index.json";
const reviews: Readonly<Record<string, { status: string }>> = index;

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
