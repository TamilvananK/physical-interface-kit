# Host your own copy

The public app is a set of static files on GitHub Pages. You can put the same files on another host.

## Try the build on your computer

From the repository root, run these after `npm ci`, one at a time. Open the address that Vite prints. Use this build to try offline use and installing, because `npm run dev` doesn't start the service worker they need.

```sh
npm run build
npm run preview
```

## Put it on a static host

Copy the **contents** of `apps/web/dist/` together under one stable directory on a dedicated HTTPS origin (loopback HTTP works locally). Include the worker, hashed assets, device directories, browser dependency notices and `registry/withdrawals.json`. Include the repository LICENSE and NOTICE alongside them. Serve JS, CSS, JSON and raster files with their proper media types and `.md` as plain UTF-8 text. Use the directory URL with a trailing slash. Device and guide routes use fragments. Serve real files at their own URLs and return an error for missing assets.

Keep `index.html`, `sw.js` and the withdrawal feed revalidatable. Long-lived immutable caching is suitable for fingerprinted JS/CSS. Stage a complete build before switching the host to it. Keep prior fingerprinted assets available during updates. Check the production content policy and host headers, then try a deep link, a verified offline save, a disconnected reload, and an online withdrawal in a disposable test registry. [Host security requirements](../SECURITY.md)

## Update to a new build

After serving the new build on the same origin and path, return to the tab. When **A new version is available.** appears, choose **Reload** to load its catalog. Each other open tab offers **Reload to finish the update** and can continue until its reader is ready. Reloading a public guide pauses it. To resume the same package version and digest, confirm the exact model, variant and current state. Save an editor draft before reloading a local preview.

For the first upgrade from a build that predates the banner, close all tabs for this app once the replacement worker is installed, then reopen the app. This lets the waiting worker activate and preserves saved packages and drafts.

## Files for the installed app

Serve `manifest.webmanifest` beside `index.html` as `application/manifest+json`. Copy the entire `icons/` directory with it and allow these stable URLs to revalidate. The installed window uses the same in-app navigation and **Reload** banner as the browser tab.
