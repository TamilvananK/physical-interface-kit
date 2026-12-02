// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("ships a standalone architecture SVG with an accessible title", () => {
  const source = readFileSync("docs/architecture.svg", "utf8");
  const doc = new DOMParser().parseFromString(source, "image/svg+xml");
  expect(doc.querySelector("parsererror")).toBeNull();
  const svg = doc.documentElement;
  expect(svg.localName).toBe("svg");
  expect(svg.namespaceURI).toBe("http://www.w3.org/2000/svg");
  expect(svg.getAttribute("viewBox")).toMatch(/^0 0 [1-9]\d* [1-9]\d*$/);
  expect(svg.querySelector(":scope > title")?.textContent?.trim()).toBeTruthy();
  expect(svg.querySelector(":scope > desc")?.textContent?.trim()).toBeTruthy();
  for (const element of doc.getElementsByTagName("*")) {
    expect(element.localName.toLowerCase()).not.toBe("script");
    for (const attribute of element.attributes) {
      if (attribute.localName === "href")
        expect(attribute.value).toMatch(/^#[^\s]+$/);
    }
  }
});
