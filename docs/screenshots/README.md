# Browser captures

Run `npm run build` and `npm run test:e2e` from the repository root on a host where Playwright can launch Chromium. The suite writes these PNGs while exercising the production preview.

| File | State |
| --- | --- |
| `catalog.png` | All four panels after the catalog accessibility scan |
| `guide.png` | Step 1 of the Practice Panel guide, after the exact model is confirmed |
| `editor.png` | The contributor’s three-control map before creating the workflow |
| `library.png` | A verified saved version in the phone-width library |

Claude Code last wrote all four images with `npm run test:e2e` on 2026-12-23, on Windows with Chromium 159.0.8154.6. The README shows [demo.gif](../demo.gif) instead. After a build, `node scripts/make-demo.mjs` records it again.
