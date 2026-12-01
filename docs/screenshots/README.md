# Browser captures

Run `npm run build` and `npm run test:e2e` from the repository root on a host where Playwright can launch Chromium. The suite writes these PNGs while exercising the production preview.

| File | State |
| --- | --- |
| `catalog.png` | The two fictional models after the catalog accessibility scan |
| `guide.png` | The first observation after exact model confirmation |
| `editor.png` | The contributor’s three-control map before creating the workflow |
| `library.png` | A verified saved version in the phone-width library |

The external reviewer captured all four images with `npm run test:e2e` on Chromium 159.0.8154.6 on 2026-12-01, because Chromium launch was blocked in the agent's sandbox. The README uses `guide.png`.
