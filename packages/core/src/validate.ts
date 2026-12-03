import { Ajv2020 } from "ajv/dist/2020.js";
import schema from "../../schema/pid-0.1.schema.json" with { type: "json" };
import type { PID } from "../../schema/types.ts";
import type { Code, Issue } from "./issues.ts";
import { semantic } from "./semantic.ts";

const structural = new Ajv2020({
  strict: true,
  allErrors: true,
  ownProperties: true,
}).compile<PID>(schema);
export function validate(value: unknown): Issue[] {
  if (
    typeof value === "object" &&
    value !== null &&
    "schemaVersion" in value &&
    value.schemaVersion !== "0.1.0"
  )
    return [
      {
        code: "E_SCHEMA_VERSION",
        path: "/schemaVersion",
        message: "Use PID 0.1.0 or upgrade the reader.",
      },
    ];
  if (structural(value)) return semantic(value);
  return (structural.errors ?? []).map((e) => {
    let code: Code = "E_SCHEMA";
    let path = e.instancePath;
    if (e.keyword === "required")
      path += "/" + String(e.params.missingProperty);
    if (e.keyword === "additionalProperties")
      path += "/" + String(e.params.additionalProperty);
    if (["maxItems", "maxProperties", "maxLength"].includes(e.keyword))
      code = "E_LIMIT";
    else if (path.includes("/bounds")) code = "E_BOUNDS";
    else if (path.endsWith("/asset")) code = "E_ASSET";
    else if (path.includes("/sourceIds") || path.includes("/sourceRefs")) code = "E_SOURCE";
    else if (path.includes("/locales") || e.keyword === "propertyNames")
      code = "E_LOCALE";
    return { code, path, message: e.message ?? "Invalid PID field." };
  });
}
