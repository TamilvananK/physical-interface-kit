# Local data

Home-screen installation reads the manifest and icons from the same static origin. The app does not record installations, send an install event or request any additional permissions.

The browser loads the built-in catalog, JavaScript, CSS and diagram from its local static origin. The browser keeps public guide progress in local storage under the app scope, package digest and workflow ID. A reload replays the recorded step IDs and times and requires model and state confirmation before resuming. The label text you type stays in the form. Completion, stop and restart clear that workflow’s progress. The application requests no camera, microphone, account or serial number. The CLI reads the package directory supplied on its command line.

The production service worker caches the app shell. Choosing **Save offline** writes the manifest, attribution and panel images to this origin’s Cache Storage, then verifies their digest. **Remove saved version** deletes that package and its saved workflow progress. The app requests the same-origin withdrawal list on public navigation, reconnect, focus and before an online guide starts or resumes. It remembers withdrawn IDs and versions locally so a later offline visit can honor a known withdrawal.

The supplied panel images are original diagrams, including the approximate LG washer panel. Before contributing other media, check both the image and its metadata for names, serial numbers, faces or location. Install-time dependency downloads are separate from viewer runtime traffic.

The editor reads images through a local file input and draws decoded pixels onto a canvas before saving a new PNG. Visible identifiers remain visible. ZIP imports are inspected in memory. The preview uses temporary blob URLs, released when the images change or the editor closes. Saving a named draft writes its manifest, image blobs and attribution in one IndexedDB transaction on this origin. Clearing the site's browser data removes its drafts. Keep a ZIP export for a portable backup.

Copying a catalog entry into the editor also reads its attribution and images through bounded streams. Import and catalog validation check for common metadata blocks. Re-encoding an individual image does not redact anything visible in the pixels. Crop or obscure identifying details locally before import and inspect the resulting preview. The application sends no analytics and loads no third-party fonts. Choosing an external source link opens that source directly and is subject to its operator’s policies.

Removing a library version and clearing site data have different effects. Removing the version deletes its cached package and matching progress. Clearing site data also removes local drafts, cached shell files and remembered withdrawals. Reconnect before starting a new public session. The application provides no cloud recovery. [Study consent and retention](research/user-test-plan.md)

After a mismatch the guide shows the entire note before **Copy what happened** writes it to the system clipboard. If clipboard access fails, it downloads the same plain text locally. The note contains the package ID, version, short digest, review status, workflow ID, step number, expected observation and app build. There is no free-text field, timestamp or automatic transmission. Share it only if you choose.

After a successful user-initiated offline save the app can ask the browser to retain site storage. It remembers the request locally. Visiting the library only reads the grant. The browser can decline, and the user can still clear site data. A storage grant does not certify a guide or change its withdrawal checks.
