import { basename, dirname, resolve } from "node:path";
import { readPackage, PackageError } from "../package-io/read.ts";
const args = process.argv.slice(2);
const json = args.includes("--json");
const paths = args.filter((arg) => arg !== "--json");
try {
  if (paths.length !== 1)
    throw new Error(
      "Usage: npm run validate -- <package directory or device.json> [--json]",
    );
  const path = resolve(paths[0]!);
  const { manifest, digest } = await readPackage(
    basename(path) === "device.json" ? dirname(path) : path,
  );
  console.log(
    json
      ? JSON.stringify({ valid: true, digest, issues: [] })
      : "Valid " +
          manifest.device.id +
          " " +
          manifest.packageVersion +
          " " +
          digest,
  );
} catch (error) {
  const issues =
    error instanceof PackageError
      ? error.issues
      : [{ code: "E_ASSET", path: "", message: String(error) }];
  console.error(
    json
      ? JSON.stringify({ valid: false, issues })
      : issues.map((i) => i.code + " " + i.path + " " + i.message).join("\n"),
  );
  process.exitCode = 1;
}
