import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { check, conclude, judge, links, type Answer } from "./published-links.ts";

const [repository, evidence, app] = links as [typeof links[0], typeof links[0], typeof links[0]];
const manual = { name: "The LG manual", url: "https://example.com/manual.pdf" };

describe("the submitted addresses", () => {
  it("are the ones on the contest form", () => {
    expect(links.slice(0, 3).map((link) => link.url)).toEqual([
      "https://github.com/TamilvananK/physical-interface-kit",
      "https://github.com/TamilvananK/physical-interface-kit/blob/main/docs/codex-evidence.md",
      "https://tamilvanank.github.io/physical-interface-kit/",
    ]);
  });
  it.each([
    [repository, "README.md"],
    [evidence, evidence.url.split("/blob/main/")[1]!],
  ])("$name has its page in this repository", (link, file) => {
    expect(readFileSync(file, "utf8")).toContain(link.shows);
  });
});

describe("judging an answer", () => {
  it("accepts the right page at its own address", () => {
    for (const link of links) expect(judge(link, { status: 200, body: "… " + link.shows + " …" })).toBeUndefined();
    expect(judge(manual, { status: 200 })).toBeUndefined();
  });
  it.each<[string, Answer, string]>([
    ["a missing page", { status: 404, body: evidence.shows! }, "The evidence pack answers 404"],
    ["a moved page", { status: 301, to: "https://github.com/someone/else" }, "The evidence pack moved to https://github.com/someone/else"],
    ["another page", { status: 200, body: "Something else" }, "The evidence pack opens, but “Codex Evidence Pack” isn't on it"],
  ])("reports %s", (_case, answer, text) => {
    expect(judge(evidence, answer)).toEqual({ serious: true, text });
  });
  it.each([0, 403, 429, 500, 503])("only warns when github.com gives no clear answer (%i)", (status) => {
    expect(judge(repository, { status })).toMatchObject({ serious: false });
    expect(judge(app, { status }), "The live app has no such excuse").toMatchObject({ serious: true });
  });
});

describe("checking a link", () => {
  const pause = () => vi.fn(async () => undefined);
  it("asks again when there was no clear answer", async () => {
    const visit = vi.fn<() => Promise<Answer>>().mockResolvedValueOnce({ status: 503 }).mockResolvedValueOnce({ status: 200, body: app.shows! });
    const wait = pause();
    expect(await check(app, visit, wait)).toBeUndefined();
    expect(visit).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledTimes(1);
  });
  it("gives up after three tries", async () => {
    const visit = vi.fn(async () => ({ status: 0 }));
    expect(await check(app, visit, pause())).toEqual({ serious: true, text: "The live app gave no clear answer (no reply)" });
    expect(visit).toHaveBeenCalledTimes(3);
  });
  it("believes a missing page at once", async () => {
    const visit = vi.fn(async () => ({ status: 404 }));
    expect(await check(evidence, visit, pause())).toMatchObject({ serious: true });
    expect(visit).toHaveBeenCalledTimes(1);
  });
});

describe("the conclusion", () => {
  const missing = { serious: true, text: "The evidence pack answers 404" };
  const unclear = { serious: false, text: "The evidence pack gave no clear answer (429)" };
  const oldManual = { serious: false, text: "The LG manual answers 404" };
  it("says that everything opens only when every submitted link did", () => {
    expect(conclude([], [], [])).toEqual({
      problems: [], unclear: [], warnings: [], verdict: "The live app works and every submitted link opens.",
    });
    expect(conclude([], [unclear], [])).toEqual({
      problems: [], unclear: [unclear.text], warnings: [unclear.text],
      verdict: "The live app works, but not every submitted link could be checked.",
    });
  });
  it("counts a broken app or a missing page as a problem, and a dead manual as a warning", () => {
    const broken = { serious: true, text: "Opening each page failed on the live app" };
    expect(conclude([broken], [missing], [oldManual])).toEqual({
      problems: [broken.text, missing.text], unclear: [], warnings: [oldManual.text], verdict: "Something is wrong. See the errors above.",
    });
    expect(conclude([], [], [{ ...oldManual, serious: true }])).toMatchObject({ problems: [], warnings: [oldManual.text] });
  });
});
