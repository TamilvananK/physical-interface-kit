import { compileFromFile } from "json-schema-to-typescript";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const schema = fileURLToPath(new URL("./pid-0.1.schema.json", import.meta.url));
const output = new URL("./types.ts", import.meta.url);
const types = await compileFromFile(schema, {
  maxItems: -1,
  ignoreMinAndMaxItems: true,
  bannerComment:
    "/* Generated from pid-0.1.schema.json by npm run types:generate. */",
});
if (process.argv.includes("--check")) {
  if ((await readFile(output, "utf8")).replaceAll("\r\n", "\n") !== types)
    throw new Error("Run npm run types:generate");
} else {
  await writeFile(output, types);
}
