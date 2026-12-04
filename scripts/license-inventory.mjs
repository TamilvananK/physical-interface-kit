import { readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const json = async (path) =>
  JSON.parse(await readFile(join(root, path), "utf8"));
const lock = await json("package-lock.json");
const rows = [];
let absent = 0;
for (const [path, record] of Object.entries(lock.packages)) {
  if (!path.includes("node_modules/") || record.link) continue;
  let pkg;
  try {
    pkg = await json(path + "/package.json");
  } catch (error) {
    if (error.code !== "ENOENT" || !record.optional) throw error;
    absent++;
    continue;
  }
  if (pkg.version !== record.version) throw Error("Lock mismatch at " + path);
  const names = (await readdir(join(root, path)))
    .filter((name) => /licen[cs]e|copying|copyright|notice/i.test(name))
    .sort();
  const license =
    typeof pkg.license === "string" ? pkg.license : pkg.license?.type;
  rows.push([
    path,
    pkg.version,
    license || "**Undeclared**",
    record.dev ? "dev" : "runtime / build",
    names.join(", ") || "Check upstream",
  ]);
}
const assets = [];
for (const id of (await readdir(join(root, "registry/devices"))).sort()) {
  for (const version of (
    await readdir(join(root, "registry/devices", id))
  ).sort()) {
    const dir = "registry/devices/" + id + "/" + version;
    const manifest = await json(dir + "/device.json");
    for (const panel of manifest.panels) {
      const bytes = await readFile(join(root, dir, panel.asset));
      assets.push(
        "| [" +
          manifest.device.model +
          " " +
          version +
          "](../" +
          dir +
          "/ATTRIBUTION.md) | " +
          panel.asset +
          " | " +
          panel.width +
          " × " +
          panel.height +
          " | " +
          bytes.length +
          " | " +
          createHash("sha256").update(bytes).digest("hex") +
          " | " +
          panel.license +
          " |",
      );
    }
  }
}
const nativePath = rows.find(
  (row) =>
    row[0].includes("node_modules/@img/sharp-") && !row[0].includes("libvips"),
);
let native = "See the platform binary's package notices on this installation.";
if (nativePath && process.platform === "win32") {
  const versions = await json(nativePath[0] + "/versions.json");
  native =
    Object.entries(versions)
      .map(([name, version]) => name + " " + version)
      .join(", ") + ".";
}
const report = [
  "# Dependency and asset licenses",
  "",
  "Generated with `node scripts/license-inventory.mjs` after a lockfile install on " +
    process.platform +
    " " +
    process.arch +
    ". The table reads manifests and notice filenames on disk for " +
    rows.length +
    " external installation paths. It omits workspace links and " +
    absent +
    " uninstalled optional paths. Nested installations appear separately. The role comes from the lockfile. Runtime / build includes tools that execute only on Node.",
  "",
  "## Redistribution",
  "",
  "Original code and the schema use Apache-2.0. Original documentation, fixture data and drawings use CC BY 4.0. Credit Physical Interface Kit contributors and identify changes when adapting the drawings. The X drawing adapts the Studio 01 diagram. The interface uses system fonts. Each fixture carries its own attribution. [LICENSE](../LICENSE) · [NOTICE](../NOTICE)",
  "",
  "Vite emits THIRD-PARTY-LICENSES.md in apps/web/dist for the modules included in the browser build. Preserve it alongside the project license, notice and package credits when copying that build. The inventory below includes additional tools such as TypeScript, Vitest, axe and Playwright. Keep their notices with any copies of those tools. A separately installed Chromium binary has its own notices and falls outside the npm inventory.",
  "",
  "Sharp and its native image libraries run during directory validation and catalog compilation. The Windows binary package declares Apache-2.0 AND LGPL-3.0-or-later. Before redistributing native binaries, have the owner or counsel check the bundled libraries' individual terms, source and relinking obligations, and which components are distributed. For any row marked Check upstream, inspect the package's README and upstream distribution before redistributing it. License metadata alone does not clear those obligations.",
  "",
  "### Components reported by the installed Sharp binary",
  "",
  native,
  "",
  "## Catalog artwork",
  "",
  "| Package and credit | File | Pixels | Bytes | SHA-256 of image | Declared rights |",
  "| --- | --- | --- | ---: | --- | --- |",
  ...assets,
  "",
  "## App icons",
  "",
  "The panel motif is original artwork by Physical Interface Kit contributors, licensed under CC BY 4.0. The SVG favicon is the source for the 32 px favicon, 180 px Apple touch icon, 192 px and 512 px app icons, and the inset 512 px maskable icon. Regenerate the PNGs with `node scripts/generate-icons.mjs`. [Source artwork and icons](../apps/web/install/icons/)",
  "",
  "## Documentation artwork",
  "",
  "The [architecture diagram](architecture.svg) is an original hand-drawn SVG by Physical Interface Kit contributors, licensed under CC BY 4.0.",
  "",
  "The README uses the Milestone D Playwright capture [guide.png](screenshots/guide.png). It reproduces the project interface and Practice Panel drawing. Credit Physical Interface Kit contributors under CC BY 4.0. Future documentation captures from the fictional smoke scenarios use the same original artwork. [Capture provenance](screenshots/README.md)",
  "",
  "## Installed npm packages",
  "",
  "| Installation path | Version | Declared license | Dependency role | Installed notice files at package root |",
  "| --- | --- | --- | --- | --- |",
  ...rows.map((row) => "| " + row.join(" | ") + " |"),
  "",
].join("\n");
await writeFile(join(root, "docs/licenses.md"), report);
console.log(
  "Inventoried " +
    rows.length +
    " installed package paths and " +
    assets.length +
    " panel images.",
);
