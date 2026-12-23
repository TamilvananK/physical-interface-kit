import { setTimeout as wait } from "node:timers/promises";

const REPOSITORY = "https://github.com/TamilvananK/physical-interface-kit";
export const LIVE = "https://tamilvanank.github.io/physical-interface-kit/";

export interface Link {
  name: string;
  url: string;
  /** Text the page has to contain. Without it, only the answer counts, not the page. */
  shows?: string;
}
/** What a visitor who isn't signed in gets. Status 0 means no answer at all. */
export interface Answer {
  status: number;
  to?: string | null;
  body?: string;
}
export interface Finding {
  serious: boolean;
  text: string;
}

/** The contest form links to the repository, the evidence pack and the live app. None of these may ever move. */
export const links: Link[] = [
  { name: "The repository", url: REPOSITORY, shows: "Physical Interface Kit" },
  { name: "The evidence pack", url: REPOSITORY + "/blob/main/docs/codex-evidence.md", shows: "Codex Evidence Pack" },
  { name: "The live app", url: LIVE, shows: "<title>Physical Interface Kit" },
  { name: "The submitted version", url: REPOSITORY + "/releases/tag/v0.1.0", shows: "v0.1.0" },
];

/** Busy, blocked or down. It says nothing about whether the page is still there. */
const unclear = ({ status }: Answer) => status === 0 || status === 403 || status === 429 || status >= 500;

/** What is wrong with a link, if anything. */
export function judge({ name, url, shows }: Link, answer: Answer): Finding | undefined {
  const { status, to, body } = answer;
  // GitHub may turn away the shared machines this runs on, so an unclear answer from it proves nothing.
  if (unclear(answer)) return { serious: url === LIVE, text: name + " gave no clear answer (" + (status || "no reply") + ")" };
  if (status >= 300 && status < 400) return { serious: true, text: name + " moved to " + to };
  if (status !== 200) return { serious: true, text: name + " answers " + status };
  if (shows && !body?.includes(shows)) return { serious: true, text: name + " opens, but “" + shows + "” isn't on it" };
  return undefined;
}

async function fetchLink({ url, shows }: Link): Promise<Answer> {
  try {
    // A submitted address has to work as it is. A source may forward to wherever its publisher keeps it now.
    const response = await fetch(url, { redirect: shows ? "manual" : "follow", signal: AbortSignal.timeout(20_000) });
    if (shows) return { status: response.status, to: response.headers.get("location"), body: await response.text() };
    // A manual can be 20 MB, and the answer is enough.
    await response.body?.cancel();
    return { status: response.status };
  } catch {
    return { status: 0 };
  }
}

/** Opens a link like a visitor who isn't signed in. Without a clear answer, it asks twice more. */
export async function check(
  link: Link,
  visit: (link: Link) => Promise<Answer> = fetchLink,
  pause: (ms: number) => Promise<unknown> = wait,
): Promise<Finding | undefined> {
  let answer = await visit(link);
  for (const seconds of [10, 30]) {
    if (!unclear(answer)) break;
    await pause(seconds * 1000);
    answer = await visit(link);
  }
  return judge(link, answer);
}

/** Sums up the run. A submitted link without a clear answer hasn't opened, so it is named on its own. */
export function conclude(app: Finding[], submitted: Finding[], manuals: Finding[]) {
  const texts = (findings: Finding[]) => findings.map((finding) => finding.text);
  const problems = texts([...app, ...submitted.filter((finding) => finding.serious)]);
  const unclear = texts(submitted.filter((finding) => !finding.serious));
  return {
    problems,
    unclear,
    // The manuals are on someone else's website. A dead link needs a new source, but the app still works.
    warnings: [...unclear, ...texts(manuals)],
    verdict: problems.length ? "Something is wrong. See the errors above."
      : unclear.length ? "The live app works, but not every submitted link could be checked."
      : "The live app works and every submitted link opens.",
  };
}
