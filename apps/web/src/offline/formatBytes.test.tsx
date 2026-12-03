import { expect, it } from "vitest";
import { formatBytes } from "./formatBytes.ts";

const KiB = 1024;
const MiB = KiB ** 2;
const GiB = KiB ** 3;

it.each([
  [0, "0 B"],
  [1, "1 B"],
  [1023, "1023 B"],
  [KiB, "1 KiB"],
  [KiB + 1, "2 KiB"],
  [MiB - 1, "1024 KiB"],
  [MiB, "1 MiB"],
  [MiB + 1, "1.1 MiB"],
  [1.5 * MiB, "1.5 MiB"],
  [GiB - 1, "1024 MiB"],
  [GiB, "1 GiB"],
  [GiB + 1, "1.1 GiB"],
])("formats %i bytes of usage as %s", (bytes, expected) => {
  expect(formatBytes(bytes)).toBe(expected);
});

it("rounds the available quota down at the displayed precision", () => {
  expect(formatBytes(KiB + 1, Math.floor)).toBe("1 KiB");
  expect(formatBytes(1.5 * MiB + 1, Math.floor)).toBe("1.5 MiB");
  expect(formatBytes(10486551 * KiB, Math.floor)).toBe("10 GiB");
});
