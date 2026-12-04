# Accessibility statement

The target is WCAG 2.2 AA for the catalog, panel, player, editor and local library. The table distinguishes code and interaction checks from tasks that still need a person using a browser or assistive technology. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

| Criterion | Evidence and remaining checks |
| --- | --- |
| 1.1.1, 1.3.1 — alternatives and structure | Panel alt text, numbered native buttons and a separate directory expose each control’s label, location and description. The guide presents instructions and observations as text. Source quality still depends on the author. |
| 1.4.1, 1.4.3, 1.4.11 — color and contrast | Directory names, numbers, shape descriptions, status text and pressed states provide cues beyond color. The external Chromium reviewer recorded zero axe violations in the six viewer states and library. Focus, marker contrast on arbitrary future photos, high-contrast mode and all themes still need visual review. |
| 1.4.4, 1.4.10 — zoom and reflow | The panel browser test checks horizontal overflow and marker alignment at 320, 360, 390, 768, 1280 and 1440 CSS pixels. The reviewer passed it at C. The same-agent D inspection used existing detail (1280) and library (375) screenshots. A real phone and browser zoom at 200% remain untested. |
| 2.1.1, 2.1.2, 2.4.1, 2.4.3 — keyboard, bypass and order | Tab reaches links, numbered controls, list alternatives and guide actions. Use Enter to activate and Space on checkboxes. The skip link targets main content. The interaction test follows confirmation, step focus and completion. The editor provides labeled numeric coordinates. A full assistive-technology authoring session remains outstanding. |
| 2.4.7, 2.4.11 — focus | Primary interactive controls have visible focus styles. Route and step changes move focus to a heading. Occlusion at high zoom and focus appearance across native select controls need manual checking. |
| 2.5.7, 2.5.8 — dragging and target size | Rectangle coordinates can be typed. Arrow keys move the selected rectangle and Shift+arrows resize it. Directory buttons provide a larger alternative to small markers. Primary buttons have a 44 CSS-pixel minimum height. Physical touch accuracy has yet to be tested. |
| 3.3.1, 3.3.2 — errors and labels | Labeled fields, exact model/variant instructions and validation issues with field paths and corrective messages are available in text. Verify comprehension in the planned study. |
| 4.1.2, 4.1.3 — names, states and announcements | Native buttons and inputs expose their names and values. Panel details and editor results use live regions. Guide errors have alert semantics. Announcement timing, repeated errors and reading order need a screen-reader walkthrough. |

For the default CSS colors, a relative-luminance calculation gave ink, muted text and links on the light page background contrast ratios of 12.35:1, 6.53:1 and 7.12:1. The same pairs on the dark page background measured 14.58:1, 11.05:1 and 9.58:1. The orange focus outline against those two page backgrounds measured 3.59:1 and 4.26:1. These samples cover the named tokens only. [Stylesheet](../apps/web/src/style.css)

**Evidence boundary.** The external reviewer ran the Chromium keyboard/axe smoke for A–C. The same agent that implemented the software reviewed the code at D and ran the DOM keyboard test. Browser launch failed locally at D. There is no independent D accessibility review, screen-reader user study or conformance certification. [C review](milestone-reports/C.md) · [D results](milestone-reports/D.md)

For an accessibility issue, tell the owner the route, input method, browser/assistive technology if you wish, action and observed result. A device serial or personal image is unnecessary.

While a step awaits confirmation, the guide requests a screen wake lock when the page is visible. A polite inline announcement reports a held lock. Pausing, stopping, completing or leaving the guide releases it. The guide still accepts observations if the browser declines.

**Print sheet** on a detail page opens the browser print dialog. Choose the workflow first when the device has several. Numbered markers match a text directory of labels and positions. Black-on-white headings identify the exact package and its review status. Each step keeps its instruction and expected observation together. Print headers and footers identify the sheet if larger text or paper settings spill onto another page.

On device pages, the model and variant come before **Available guides**, followed by the diagram. Below 768 CSS pixels, the control directory, source evidence and attribution start collapsed. Tab to a summary and press Enter or Space to toggle it. The compact **Why?** notice and the focused model heading reference the full unreviewed warning as their accessible description. Guide links for unreviewed models open a locked-state explanation with the full warning visible.

Route changes focus the page heading. Keyboard navigation keeps the focus ring. The phone browser test checks the first viewport, disclosure keys, the print selector and search field, and runs axe on the catalog and device pages. Results for this revision are tracked in the [Milestone D report](milestone-reports/D.md#ux-batch-after-external-site-review).
