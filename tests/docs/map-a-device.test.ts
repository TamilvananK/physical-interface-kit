import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, it } from "vitest";

const file = ".agents/skills/map-a-device/SKILL.md";
const read = () => readFileSync(file, "utf8");

it("has the name of its folder and says when to use it", () => {
  const [, fields] = read().match(/^---\n([\s\S]*?)\n---\n/)!;
  const names = fields!.split("\n").map((line) => line.split(": ")[0]);
  expect(names).toEqual(["name", "description"]);
  expect(fields).toContain("name: map-a-device\n");
  const description = fields!.match(/^description: (.*)$/m)![1]!;
  expect(description).toMatch(/^Use when /);
  expect(description.length).toBeLessThanOrEqual(1024);
});

it("points only to files that exist", () => {
  const links = [...read().matchAll(/\]\((?!https?:)([^)#]+)/g)].map((match) => match[1]!);
  const paths = [...read().matchAll(/`((?:registry|tests|docs|packages|apps)\/[\w./-]+)`/g)].map((match) => match[1]!);
  expect(links.length).toBeGreaterThan(0);
  expect(links.filter((link) => !existsSync(join(dirname(file), link)))).toEqual([]);
  expect(paths.filter((path) => !existsSync(path))).toEqual([]);
});

it("names only commands that exist", () => {
  const { scripts } = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
  const commands = [...read().matchAll(/npm run ([\w:]+)/g)].map((match) => match[1]!);
  expect(commands).toContain("validate");
  expect(commands.filter((command) => !(command in scripts))).toEqual([]);
});
