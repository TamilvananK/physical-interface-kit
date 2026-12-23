import { existsSync, globSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { expect, it } from "vitest";

// `**` skips folders that start with a dot. The build copies packages into apps/web/public.
const pages = globSync(["**/*.md", ".agents/**/*.md", ".github/**/*.md"], {
  exclude: ["**/node_modules/**", "**/dist/**", "apps/web/public/**"],
}).map((page) => page.replaceAll("\\", "/")).sort();
const prose = (page: string) => readFileSync(page, "utf8").replace(/^```[\s\S]*?^```/gm, "");

/** The address GitHub gives each heading on a page. */
function headings(page: string) {
  const seen = new Map<string, number>();
  return [...prose(page).matchAll(/^#{1,6} (.+)$/gm)].map(([, title]) => {
    const slug = title!.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim().toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    return count ? slug + "-" + count : slug;
  });
}

function broken(page: string) {
  const text = prose(page).replace(/`[^`\n]*`/g, "");
  const targets = [
    ...[...text.matchAll(/\]\(<?([^)\s>]+)>?(?: "[^"]*")?\)/g)],
    ...[...text.matchAll(/(?:src|href)="([^"]+)"/g)],
  ].map((match) => match[1]!).filter((target) => !/^[a-z]+:/i.test(target));
  return targets.filter((target) => {
    const [path, anchor] = target.split("#") as [string, string?];
    const file = path ? posix.join(posix.dirname(page), decodeURIComponent(path)) : page;
    return !existsSync(file) || (anchor !== undefined && file.endsWith(".md") && !headings(file).includes(anchor));
  });
}

it("reads the pages that visitors and coding agents open", () => {
  expect(pages).toEqual(expect.arrayContaining([
    "README.md", "docs/codex-evidence.md", ".agents/skills/map-a-device/SKILL.md", ".github/pull_request_template.md",
  ]));
});

it("finds every file and heading that the pages link to", () => {
  expect(pages.flatMap((page) => broken(page).map((target) => page + " links to " + target))).toEqual([]);
});
