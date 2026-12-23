# Dependency and asset licenses

Generated with `node scripts/license-inventory.mjs` after a lockfile install on win32 x64. The table reads manifests and notice filenames on disk for 231 external installation paths. It omits workspace links and 53 uninstalled optional paths. Nested installations appear separately. The role comes from the lockfile. Runtime / build includes tools that execute only on Node.

## Redistribution

Original code and the schema use Apache-2.0. Original documentation, fixture data and drawings use CC BY 4.0. Credit Physical Interface Kit contributors and identify changes when adapting the drawings. The X drawing adapts the Studio 01 diagram. The interface uses system fonts. Each fixture carries its own attribution. [LICENSE](../LICENSE) · [NOTICE](../NOTICE)

Vite emits THIRD-PARTY-LICENSES.md in apps/web/dist for the modules included in the browser build. Preserve it alongside the project license, notice and package credits when copying that build. The inventory below includes additional tools such as TypeScript, Vitest, axe and Playwright. Keep their notices with any copies of those tools. A separately installed Chromium binary has its own notices and falls outside the npm inventory.

Sharp and its native image libraries run during directory validation and catalog compilation. The Windows binary package declares Apache-2.0 AND LGPL-3.0-or-later. Before redistributing native binaries, have the owner or counsel check the bundled libraries' individual terms, source and relinking obligations, and which components are distributed. For any row marked Check upstream, inspect the package's README and upstream distribution before redistributing it. License metadata alone does not clear those obligations.

### Components reported by the installed Sharp binary

aom 3.15.3, archive 3.8.11, cairo 1.18.6, cgif 0.5.4, exif 0.6.26, expat 2.11.0, ffi 3.8.2, fontconfig 2.18.4, freetype 2.15.0, fribidi 1.0.18, glib 2.91.0, harfbuzz 15.2.0, heif 1.23.7, highway 1.4.0, imagequant 2.4.1, lcms 2.20, mozjpeg 0826579, pango 1.58.2, pixman 0.46.4, png 1.6.59, proxy-libintl 0.5, rsvg 2.63.4, tiff 4.7.2, uhdr 2.0.2, vips 8.18.8, webp 1.6.0, xml2 2.15.4, zlib-ng 2.3.3.

## Catalog artwork

| Package and credit | File | Pixels | Bytes | SHA-256 of image | Declared rights |
| --- | --- | --- | ---: | --- | --- |
| [Practice Panel 0.1.1](../registry/devices/demo.example.practice-panel/0.1.1/ATTRIBUTION.md) | assets/front.png | 1200 × 600 | 15743 | ef0c3b3013839e9074b0b7c509126cca9dfe387f5135c037089633123c9627ed | CC-BY-4.0 |
| [Practice Panel X 0.1.1](../registry/devices/demo.example.practice-panel-x/0.1.1/ATTRIBUTION.md) | assets/front.png | 1200 × 600 | 32001 | e5cecf8d755a6860e5ee8536b3b6352a18df046bdcd9d1771ec1676d747da702 | CC-BY-4.0 |
| [T65SKSF4Z 0.1.0](../registry/devices/lg.t65sksf4z/0.1.0/ATTRIBUTION.md) | assets/front.png | 1200 × 470 | 34890 | 483677ef5871ce13eb212b1f6c6409fc12446e171d706b79f1fd40a299c7479a | CC-BY-4.0 |
| [T65SKSF4Z 0.1.1](../registry/devices/lg.t65sksf4z/0.1.1/ATTRIBUTION.md) | assets/front.png | 1200 × 470 | 34890 | 483677ef5871ce13eb212b1f6c6409fc12446e171d706b79f1fd40a299c7479a | CC-BY-4.0 |
| [183INV CAN 0.1.0](../registry/devices/voltas.183inv-can/0.1.0/ATTRIBUTION.md) | assets/front.png | 680 × 1480 | 37969 | ff5b2607ea79d027b1c94356636a175eb64e6e354a3895257726f34df9d0e35b | CC-BY-4.0 |
| [183INV CAN 0.1.1](../registry/devices/voltas.183inv-can/0.1.1/ATTRIBUTION.md) | assets/front.png | 680 × 1480 | 37969 | ff5b2607ea79d027b1c94356636a175eb64e6e354a3895257726f34df9d0e35b | CC-BY-4.0 |

## App icons

The panel motif is original artwork by Physical Interface Kit contributors, licensed under CC BY 4.0. The SVG favicon is the source for the 32 px favicon, 180 px Apple touch icon, 192 px and 512 px app icons, and the inset 512 px maskable icon. Regenerate the PNGs with `node scripts/generate-icons.mjs`. [Source artwork and icons](../apps/web/install/icons/)

## Documentation artwork

The [architecture diagram](architecture.svg) is an original hand-drawn SVG by Physical Interface Kit contributors, licensed under CC BY 4.0.

The README shows [demo.gif](demo.gif), which `node scripts/make-demo.mjs` records from the built app. It reproduces the project interface and the original, approximate drawing of the LG washer's panel, without manufacturer artwork. [Credit of that drawing](../registry/devices/lg.t65sksf4z/0.1.1/ATTRIBUTION.md) The Playwright captures in [screenshots](screenshots/README.md) reproduce the project interface and its original drawings. Credit Physical Interface Kit contributors under CC BY 4.0.

## Installed npm packages

| Installation path | Version | Declared license | Dependency role | Installed notice files at package root |
| --- | --- | --- | --- | --- |
| node_modules/@apidevtools/json-schema-ref-parser | 11.9.3 | MIT | dev | LICENSE |
| node_modules/@axe-core/playwright | 4.14.1 | MPL-2.0 | dev | LICENSE |
| node_modules/@babel/code-frame | 7.29.7 | MIT | dev | LICENSE |
| node_modules/@babel/code-frame/node_modules/js-tokens | 4.0.0 | MIT | dev | LICENSE |
| node_modules/@babel/helper-string-parser | 7.29.15 | MIT | dev | LICENSE |
| node_modules/@babel/helper-validator-identifier | 7.29.7 | MIT | dev | LICENSE |
| node_modules/@babel/parser | 7.29.15 | MIT | dev | LICENSE |
| node_modules/@babel/runtime | 7.29.16 | MIT | dev | LICENSE |
| node_modules/@babel/types | 7.29.15 | MIT | dev | LICENSE |
| node_modules/@bcoe/v8-coverage | 1.0.2 | MIT | dev | LICENSE.md, LICENSE.txt |
| node_modules/@cacheable/memory | 2.2.0 | MIT | dev | LICENSE |
| node_modules/@cacheable/utils | 2.5.0 | MIT | dev | LICENSE |
| node_modules/@eslint-community/eslint-utils | 4.10.1 | MIT | dev | LICENSE |
| node_modules/@eslint-community/eslint-utils/node_modules/eslint-visitor-keys | 3.4.3 | Apache-2.0 | dev | LICENSE |
| node_modules/@eslint-community/regexpp | 4.12.4 | MIT | dev | LICENSE |
| node_modules/@eslint/config-array | 0.23.7 | Apache-2.0 | dev | LICENSE |
| node_modules/@eslint/config-helpers | 0.7.0 | Apache-2.0 | dev | LICENSE |
| node_modules/@eslint/core | 1.2.1 | Apache-2.0 | dev | LICENSE |
| node_modules/@eslint/object-schema | 3.0.5 | Apache-2.0 | dev | LICENSE |
| node_modules/@eslint/plugin-kit | 0.7.3 | Apache-2.0 | dev | LICENSE |
| node_modules/@exodus/bytes | 1.16.0 | MIT | dev | LICENSE |
| node_modules/@humanfs/core | 0.19.2 | Apache-2.0 | dev | LICENSE |
| node_modules/@humanfs/node | 0.16.8 | Apache-2.0 | dev | LICENSE |
| node_modules/@humanfs/types | 0.15.0 | Apache-2.0 | dev | Check upstream |
| node_modules/@humanwhocodes/module-importer | 1.0.1 | Apache-2.0 | dev | LICENSE |
| node_modules/@humanwhocodes/retry | 0.4.3 | Apache-2.0 | dev | LICENSE |
| node_modules/@img/colour | 1.1.0 | MIT | runtime / build | LICENSE.md |
| node_modules/@img/sharp-win32-x64 | 0.35.6 | Apache-2.0 AND LGPL-3.0-or-later | runtime / build | LICENSE |
| node_modules/@isaacs/nonrecursive-glob-match | 1.1.0 | BlueOak-1.0.0 | dev | LICENSE.md |
| node_modules/@jridgewell/resolve-uri | 3.1.3 | MIT | dev | LICENSE |
| node_modules/@jridgewell/sourcemap-codec | 1.6.0 | MIT | dev | LICENSE |
| node_modules/@jridgewell/trace-mapping | 0.3.31 | MIT | dev | LICENSE |
| node_modules/@jsdevtools/ono | 7.1.3 | MIT | dev | LICENSE |
| node_modules/@keyv/bigmap | 1.3.1 | MIT | dev | LICENSE |
| node_modules/@keyv/serialize | 1.1.1 | MIT | dev | LICENSE |
| node_modules/@oxc-project/types | 0.160.0 | MIT | dev | LICENSE |
| node_modules/@playwright/test | 1.65.1 | Apache-2.0 | dev | LICENSE, NOTICE |
| node_modules/@rolldown/binding-win32-x64-msvc | 1.3.4 | MIT | dev | Check upstream |
| node_modules/@rolldown/pluginutils | 1.1.1 | MIT | dev | LICENSE |
| node_modules/@standard-schema/spec | 1.1.0 | MIT | dev | LICENSE |
| node_modules/@testing-library/dom | 10.4.2 | MIT | dev | LICENSE |
| node_modules/@testing-library/react | 16.3.3 | MIT | dev | LICENSE |
| node_modules/@testing-library/user-event | 14.6.13 | MIT | dev | LICENSE |
| node_modules/@types/aria-query | 5.0.4 | MIT | dev | LICENSE |
| node_modules/@types/chai | 5.2.3 | MIT | dev | LICENSE |
| node_modules/@types/deep-eql | 4.0.2 | MIT | dev | LICENSE |
| node_modules/@types/esrecurse | 4.3.1 | MIT | dev | LICENSE |
| node_modules/@types/estree | 1.0.11 | MIT | dev | LICENSE |
| node_modules/@types/json-schema | 7.0.15 | MIT | dev | LICENSE |
| node_modules/@types/lodash | 4.17.28 | MIT | dev | LICENSE |
| node_modules/@types/node | 24.19.4 | MIT | dev | LICENSE |
| node_modules/@types/react | 19.3.3 | MIT | dev | LICENSE |
| node_modules/@types/react-dom | 19.3.0 | MIT | dev | LICENSE |
| node_modules/@typescript-eslint/eslint-plugin | 8.74.0 | MIT | dev | LICENSE |
| node_modules/@typescript-eslint/eslint-plugin/node_modules/ignore | 7.0.17 | MIT | dev | LICENSE-MIT |
| node_modules/@typescript-eslint/parser | 8.74.0 | MIT | dev | LICENSE |
| node_modules/@typescript-eslint/project-service | 8.74.0 | MIT | dev | LICENSE |
| node_modules/@typescript-eslint/scope-manager | 8.74.0 | MIT | dev | LICENSE |
| node_modules/@typescript-eslint/tsconfig-utils | 8.74.0 | MIT | dev | LICENSE |
| node_modules/@typescript-eslint/type-utils | 8.74.0 | MIT | dev | LICENSE |
| node_modules/@typescript-eslint/types | 8.74.0 | MIT | dev | LICENSE |
| node_modules/@typescript-eslint/typescript-estree | 8.74.0 | MIT | dev | LICENSE |
| node_modules/@typescript-eslint/utils | 8.74.0 | MIT | dev | LICENSE |
| node_modules/@typescript-eslint/visitor-keys | 8.74.0 | MIT | dev | LICENSE |
| node_modules/@vitest/coverage-v8 | 4.1.12 | MIT | dev | LICENSE |
| node_modules/@vitest/expect | 4.1.12 | MIT | dev | LICENSE |
| node_modules/@vitest/mocker | 4.1.12 | MIT | dev | LICENSE |
| node_modules/@vitest/pretty-format | 4.1.12 | MIT | dev | LICENSE |
| node_modules/@vitest/runner | 4.1.12 | MIT | dev | LICENSE |
| node_modules/@vitest/snapshot | 4.1.12 | MIT | dev | LICENSE |
| node_modules/@vitest/spy | 4.1.12 | MIT | dev | LICENSE |
| node_modules/@vitest/utils | 4.1.12 | MIT | dev | LICENSE |
| node_modules/@zip.js/zip.js | 2.25.1 | BSD-3-Clause | runtime / build | LICENSE |
| node_modules/acorn | 8.19.0 | MIT | dev | LICENSE |
| node_modules/acorn-jsx | 5.3.2 | MIT | dev | LICENSE |
| node_modules/ajv | 6.15.0 | MIT | dev | LICENSE |
| node_modules/ansi-regex | 5.0.1 | MIT | dev | license |
| node_modules/ansi-styles | 5.2.0 | MIT | dev | license |
| node_modules/argparse | 2.0.1 | Python-2.0 | dev | LICENSE |
| node_modules/aria-query | 5.3.0 | Apache-2.0 | dev | LICENSE |
| node_modules/assertion-error | 2.0.1 | MIT | dev | LICENSE |
| node_modules/ast-v8-to-istanbul | 1.0.8 | MIT | dev | LICENSE |
| node_modules/axe-core | 4.14.1 | MPL-2.0 | dev | LICENSE, LICENSE-3RD-PARTY.txt |
| node_modules/balanced-match | 4.0.4 | MIT | dev | LICENSE.md |
| node_modules/bcp-47 | 2.1.2 | MIT | dev | license |
| node_modules/bcp-47-match | 2.0.3 | MIT | dev | license |
| node_modules/brace-expansion | 5.1.2 | MIT | dev | LICENSE |
| node_modules/cacheable | 2.5.0 | MIT | dev | LICENSE |
| node_modules/chai | 6.3.0 | MIT | dev | LICENSE |
| node_modules/convert-source-map | 2.0.0 | MIT | dev | LICENSE |
| node_modules/cross-spawn | 7.1.2 | MIT | dev | LICENSE |
| node_modules/csstype | 3.2.4 | MIT | dev | LICENSE |
| node_modules/data-urls | 8.0.0 | MIT | dev | LICENSE.txt |
| node_modules/debug | 4.4.3 | MIT | dev | LICENSE |
| node_modules/decimal.js | 10.6.0 | MIT | dev | LICENCE.md |
| node_modules/deep-is | 0.1.4 | MIT | dev | LICENSE |
| node_modules/dequal | 2.0.3 | MIT | dev | license |
| node_modules/detect-libc | 2.1.2 | Apache-2.0 | runtime / build | LICENSE |
| node_modules/dom-accessibility-api | 0.5.16 | MIT | dev | LICENSE.md |
| node_modules/entities | 9.0.0 | BSD-2-Clause | dev | LICENSE |
| node_modules/es-module-lexer | 2.3.2 | MIT | dev | LICENSE |
| node_modules/escape-string-regexp | 4.0.0 | MIT | dev | license |
| node_modules/eslint | 10.16.0 | MIT | dev | LICENSE |
| node_modules/eslint-scope | 9.1.2 | BSD-2-Clause | dev | LICENSE |
| node_modules/eslint-visitor-keys | 5.0.1 | Apache-2.0 | dev | LICENSE |
| node_modules/espree | 11.2.0 | BSD-2-Clause | dev | LICENSE |
| node_modules/esquery | 1.7.0 | BSD-3-Clause | dev | license.txt |
| node_modules/esrecurse | 4.3.0 | BSD-2-Clause | dev | Check upstream |
| node_modules/estraverse | 5.3.0 | BSD-2-Clause | dev | LICENSE.BSD |
| node_modules/estree-walker | 3.0.3 | MIT | dev | LICENSE |
| node_modules/esutils | 2.0.3 | BSD-2-Clause | dev | LICENSE.BSD |
| node_modules/expect-type | 1.4.0 | Apache-2.0 | dev | LICENSE |
| node_modules/fake-indexeddb | 6.2.8 | Apache-2.0 | dev | LICENSE |
| node_modules/fast-deep-equal | 3.1.3 | MIT | runtime / build | LICENSE |
| node_modules/fast-json-stable-stringify | 2.1.0 | MIT | dev | LICENSE |
| node_modules/fast-levenshtein | 2.0.6 | MIT | dev | LICENSE.md |
| node_modules/fast-uri | 3.1.9 | BSD-3-Clause | runtime / build | LICENSE |
| node_modules/fdir | 6.5.0 | MIT | dev | LICENSE |
| node_modules/file-entry-cache | 11.1.5 | MIT | dev | LICENSE |
| node_modules/find-up | 5.0.0 | MIT | dev | license |
| node_modules/flat-cache | 6.1.23 | MIT | dev | LICENSE |
| node_modules/flatted | 3.5.0 | ISC | dev | LICENSE |
| node_modules/glob-parent | 6.0.2 | ISC | dev | LICENSE |
| node_modules/has-flag | 4.0.0 | MIT | dev | license |
| node_modules/hashery | 1.5.1 | MIT | dev | LICENSE |
| node_modules/hookified | 1.15.1 | MIT | dev | LICENSE |
| node_modules/html-encoding-sniffer | 7.0.0 | MIT | dev | LICENSE.txt |
| node_modules/html-escaper | 2.0.2 | MIT | dev | LICENSE.txt |
| node_modules/ignore | 5.3.2 | MIT | dev | LICENSE-MIT |
| node_modules/image-size | 2.3.0 | MIT | runtime / build | LICENSE |
| node_modules/imurmurhash | 0.1.4 | MIT | dev | Check upstream |
| node_modules/is-alphabetical | 2.0.1 | MIT | dev | license |
| node_modules/is-alphanumerical | 2.0.1 | MIT | dev | license |
| node_modules/is-decimal | 2.0.1 | MIT | dev | license |
| node_modules/is-extglob | 2.1.1 | MIT | dev | LICENSE |
| node_modules/is-glob | 4.0.3 | MIT | dev | LICENSE |
| node_modules/is-potential-custom-element-name | 1.0.1 | MIT | dev | LICENSE-MIT.txt |
| node_modules/isexe | 2.0.0 | ISC | dev | LICENSE |
| node_modules/istanbul-lib-coverage | 3.2.2 | BSD-3-Clause | dev | LICENSE |
| node_modules/istanbul-lib-report | 3.0.1 | BSD-3-Clause | dev | LICENSE |
| node_modules/istanbul-reports | 3.2.0 | BSD-3-Clause | dev | LICENSE |
| node_modules/js-tokens | 10.0.2 | MIT | dev | LICENSE |
| node_modules/js-yaml | 4.3.2 | MIT | dev | LICENSE |
| node_modules/jsdom | 31.0.1 | MIT | dev | LICENSE.txt |
| node_modules/json-schema-to-typescript | 15.0.4 | MIT | dev | LICENCE.md |
| node_modules/json-schema-traverse | 0.4.1 | MIT | dev | LICENSE |
| node_modules/json-stable-stringify-without-jsonify | 1.0.1 | MIT | dev | LICENSE |
| node_modules/jsqr | 1.4.0 | Apache-2.0 | dev | LICENSE |
| node_modules/keyv | 5.6.0 | MIT | dev | LICENSE |
| node_modules/levn | 0.4.1 | MIT | dev | LICENSE |
| node_modules/lightningcss | 1.33.0 | MPL-2.0 | dev | LICENSE |
| node_modules/lightningcss-win32-x64-msvc | 1.33.0 | MPL-2.0 | dev | LICENSE |
| node_modules/locate-path | 6.0.0 | MIT | dev | license |
| node_modules/lodash | 4.18.1 | MIT | dev | LICENSE |
| node_modules/lru-cache | 11.5.4 | BlueOak-1.0.0 | dev | LICENSE.md |
| node_modules/lz-string | 1.5.0 | MIT | dev | LICENSE |
| node_modules/magic-string | 0.30.21 | MIT | dev | LICENSE |
| node_modules/magicast | 0.5.5 | MIT | dev | LICENSE |
| node_modules/make-dir | 4.0.0 | MIT | dev | license |
| node_modules/minimatch | 11.0.10 | BlueOak-1.0.0 | dev | LICENSE.md |
| node_modules/minimist | 1.2.8 | MIT | dev | LICENSE |
| node_modules/ms | 2.1.3 | MIT | dev | license.md |
| node_modules/nanoid | 3.3.20 | MIT | dev | LICENSE |
| node_modules/napi-windows-process-start-time | 0.1.0 | MIT | dev | LICENSE |
| node_modules/natural-compare | 1.4.0 | MIT | dev | Check upstream |
| node_modules/obug | 2.2.1 | MIT | dev | LICENSE |
| node_modules/optionator | 0.9.4 | MIT | dev | LICENSE |
| node_modules/p-limit | 3.1.0 | MIT | dev | license |
| node_modules/p-locate | 5.0.0 | MIT | dev | license |
| node_modules/parse5 | 8.1.1 | MIT | dev | LICENSE |
| node_modules/parse5-parser-stream | 8.1.1 | MIT | dev | LICENSE |
| node_modules/path-exists | 4.0.0 | MIT | dev | license |
| node_modules/path-key | 3.1.1 | MIT | dev | license |
| node_modules/pathe | 2.0.3 | MIT | dev | LICENSE |
| node_modules/picocolors | 1.1.1 | ISC | dev | LICENSE |
| node_modules/picomatch | 4.0.7 | MIT | dev | LICENSE |
| node_modules/playwright | 1.65.1 | Apache-2.0 | dev | LICENSE, NOTICE, ThirdPartyNotices.txt |
| node_modules/playwright-core | 1.65.1 | Apache-2.0 | dev | LICENSE, NOTICE, ThirdPartyNotices.txt |
| node_modules/postcss | 8.5.34 | MIT | dev | LICENSE |
| node_modules/prelude-ls | 1.2.1 | MIT | dev | LICENSE |
| node_modules/prettier | 3.10.1 | MIT | dev | LICENSE, THIRD-PARTY-NOTICES.md |
| node_modules/pretty-format | 27.5.1 | MIT | dev | LICENSE |
| node_modules/punycode | 2.3.1 | MIT | dev | LICENSE-MIT.txt |
| node_modules/qified | 0.10.1 | MIT | dev | LICENSE |
| node_modules/qified/node_modules/hookified | 2.2.0 | MIT | dev | LICENSE |
| node_modules/react | 19.3.1 | MIT | runtime / build | LICENSE |
| node_modules/react-dom | 19.3.1 | MIT | runtime / build | LICENSE |
| node_modules/react-is | 17.0.2 | MIT | dev | LICENSE |
| node_modules/require-from-string | 2.0.2 | MIT | runtime / build | license |
| node_modules/rolldown | 1.3.4 | MIT | dev | LICENSE, THIRD-PARTY-LICENSE |
| node_modules/saxes | 6.0.0 | ISC | dev | Check upstream |
| node_modules/scheduler | 0.28.0 | MIT | runtime / build | LICENSE |
| node_modules/semver | 7.8.6 | ISC | runtime / build | LICENSE |
| node_modules/sharp | 0.35.6 | Apache-2.0 | runtime / build | LICENSE |
| node_modules/shebang-command | 2.0.0 | MIT | dev | license |
| node_modules/shebang-regex | 3.0.0 | MIT | dev | license |
| node_modules/siginfo | 2.0.0 | ISC | dev | LICENSE |
| node_modules/source-map-js | 1.3.0 | BSD-3-Clause | dev | LICENSE |
| node_modules/stackback | 0.0.2 | MIT | dev | Check upstream |
| node_modules/std-env | 4.3.0 | MIT | dev | LICENCE |
| node_modules/supports-color | 7.2.0 | MIT | dev | license |
| node_modules/tinybench | 2.9.0 | MIT | dev | LICENSE |
| node_modules/tinyexec | 1.4.0 | MIT | dev | LICENSE |
| node_modules/tinyglobby | 0.2.17 | MIT | dev | LICENSE |
| node_modules/tinyrainbow | 3.2.0 | MIT | dev | LICENCE |
| node_modules/tldts | 7.6.4 | MIT | dev | LICENSE |
| node_modules/tldts-core | 7.6.4 | MIT | dev | LICENSE |
| node_modules/tough-cookie | 6.1.0 | BSD-3-Clause | dev | LICENSE |
| node_modules/tr46 | 7.0.0 | MIT | dev | LICENSE.md |
| node_modules/ts-api-utils | 2.5.0 | MIT | dev | LICENSE.md |
| node_modules/type-check | 0.4.0 | MIT | dev | LICENSE |
| node_modules/typescript | 5.9.3 | Apache-2.0 | dev | LICENSE.txt, ThirdPartyNoticeText.txt |
| node_modules/typescript-eslint | 8.74.0 | MIT | dev | LICENSE |
| node_modules/undici | 8.14.0 | MIT | dev | LICENSE |
| node_modules/undici-types | 7.24.6 | MIT | dev | LICENSE |
| node_modules/uqr | 0.1.3 | MIT | runtime / build | LICENSE |
| node_modules/uri-js | 4.4.1 | BSD-2-Clause | dev | LICENSE |
| node_modules/vite | 8.4.0 | MIT | dev | LICENSE.md |
| node_modules/vitest | 4.1.12 | MIT | dev | LICENSE.md |
| node_modules/w3c-xmlserializer | 6.0.0 | MIT | dev | LICENSE.md |
| node_modules/webidl-conversions | 8.0.1 | BSD-2-Clause | dev | LICENSE.md |
| node_modules/whatwg-mimetype | 5.0.0 | MIT | dev | LICENSE.txt |
| node_modules/whatwg-url | 17.3.0 | MIT | dev | LICENSE.txt |
| node_modules/which | 2.0.2 | ISC | dev | LICENSE |
| node_modules/why-is-node-running | 2.3.0 | MIT | dev | LICENSE |
| node_modules/word-wrap | 1.2.5 | MIT | dev | LICENSE |
| node_modules/xml-name-validator | 5.0.0 | Apache-2.0 | dev | LICENSE.txt |
| node_modules/xmlchars | 2.2.0 | MIT | dev | LICENSE |
| node_modules/yocto-queue | 0.1.0 | MIT | dev | license |
| packages/core/node_modules/ajv | 8.20.0 | MIT | runtime / build | LICENSE |
| packages/core/node_modules/json-schema-traverse | 1.0.0 | MIT | runtime / build | LICENSE |
