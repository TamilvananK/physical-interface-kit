# Browser captures

Run `npm run build` and `npm run test:e2e` from the repository root on a host where Playwright can launch Chromium. The suite writes these PNGs while exercising the production preview.

| File | State |
| --- | --- |
| `catalog.png` | The two fictional models after the catalog accessibility scan |
| `guide.png` | The first observation after exact model confirmation |
| `editor.png` | The contributor’s three-control map before creating the workflow |
| `library.png` | A verified saved version in the phone-width library |

Chromium launch was blocked during the agent’s D run. The separate `panel-C.png` is the existing 1280-pixel Playwright detail capture from the pre-D working directory. It shows the earlier attribution footer. It illustrates the README and does not count as a D capture.
