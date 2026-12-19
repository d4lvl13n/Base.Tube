# Base.Tube MCP Apps

These four embedded views share the public website’s thumbnail measurements. The website imports `metrics.ts` as a pure module. Canvas, browser file handling and object URLs stay in `src/components/v2/thumbnail-tester/analysis.ts`. Nothing in that tester uploads a file.

## Local verification

From `blog-nextjs`, use Node 24 or 26 and the locked dependencies.

```sh
npm ci
npm run check:plugin-ui
./node_modules/.bin/playwright install chromium
npm run test:plugin-ui
```

An installed Chrome can replace the Chromium download with `CHROME_CHANNEL=chrome npm run test:plugin-ui`. Run `npm run build:plugin-ui` to produce the distributable without starting a browser.

- `metrics.test.mjs` compares identical RGBA buffers, then independently decodes the site’s WebP examples and synthetic PNG and JPEG edge cases. Keep the fixture’s normalization in step with the backend image reader. The limit is two points for percentages or 0.15 for the badge detail ratio. Both readers center the crop on integer coordinates, flatten transparency against `#0f0f0f` and measure a 320 × 180 copy. Sharp uses cubic interpolation to match Chrome’s high quality canvas rendering. The full import is never cropped.
- `cards.test.mjs` loads the production HTML into an iframe restricted to scripts with no network resources. The real MCP Apps SDK performs initialization, notifications and tool calls against an in-memory test host. The scenarios cover a different selection from the recommendation, a tie, auth interruption, idempotent retry, an expired attachment, an explicit switch to text, asynchronous audit polling, public-only reports, private drafts, invalid URLs, keyboard actions and fallback instructions. Local fixtures include the three coffee samples. No account or external API is involved.
- `output/playwright` contains screenshots, accessibility trees, axe violations and pixel comparison deltas. Set `UI_EVIDENCE` to choose another folder. Before release, repeat the flows in actual clients, including the first sign-in, fresh host file references after authorization, keyboard and screen-reader checks, external links and host support for embedded data images. A simulated host does not verify issuer configuration or prove the ChatGPT sandbox permits everything exercised here.
- `pack.test.mjs` confirms the archive inventory, its digest, exact file bytes, inlined code and absence of fixture markers. The GitHub workflow builds a second time and checks the first digest. It publishes only CI artifacts. It never deploys a service.

## Delivery to the backend

The build emits `plugin-ui/dist/basetube-ui-v1.tar.gz` and its `.sha256` file. The archive has exactly five entries at its root. Verify the digest from the approved CI job and pin it in the server release before installing these files into `base-be/plugins/ui/`.

| File | Consumer |
|---|---|
| `metrics.cjs` | Server-side crop and seven measurements |
| `thumbnail-v1.html` | `preview_thumbnail` and `analyze_thumbnail` |
| `compare-v1.html` | `compare_thumbnails` |
| `audit-v1.html` | `audit_youtube_channel` and `get_audit_report` |
| `project-v1.html` | `create_studio_project` |

The server serves each HTML file at `ui://basetube/<filename>` using `text/html;profile=mcp-app`. The host must allow inline script and style plus `data:` images. The views require no connection to a CDN, browser storage, OAuth tokens or direct requests to Base.Tube. Publish the backend and these files together. To roll back, restore the previous server with its matching archive. For a breaking wire change use new resource URIs.

## Runtime boundaries

The authoritative input and output schemas live in the backend at `src/mcp/contracts/mcp-tools.v1.json`. `contracts.ts` additionally narrows fields used by the UI. The host delivers arguments and structured results through [MCP Apps](https://developers.openai.com/plugins/build/chatgpt-ui). `_meta.locale` selects the language. `_meta.channel` names a queued audit. `_meta.previews` contains up to three ordered entries with `label` and `dataUrl` for display only. Each is a JPEG, PNG or WebP of at most 40 KiB. No URL from AI prose becomes an action.

Selecting a tile and reviewing a draft have no server effects. A distinct click submits `create_studio_project` via the host. A retry in the same card retains the request key while the selected source and approved brief stay unchanged. Image imports send only the selected host file and its signed variant reference. Link-based briefs and audit experiments never reimport a public image. When a file expires, reattach it in chat or explicitly review a text-only draft. When tools are unavailable, continue in chat. Generated images, payments and publishing have no UI or call path in these resources.
