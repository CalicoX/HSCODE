# 17TRACK code lookup

The project serves [HS](http://127.0.0.1:4180/), [U.S. HTS](http://127.0.0.1:4180/hts.html), [Schedule B](http://127.0.0.1:4180/schedule-b.html) and the [tools directory](http://127.0.0.1:4180/tools.html). The classification data is a local 2026 snapshot. Check the relevant official schedule before using a result.

## Run locally

Use a recent Node.js release with npm.

```sh
npm ci
npm run dev
```

The server listens on 127.0.0.1 port 4180. Set PORT to change it. Refresh the browser after editing. The development server watches the React bundle. Restart after regenerating reference data.

The build compiles the Tailwind CSS entrypoint at `src/styles/tailwind.css` before bundling the React UI. The generated `assets/tailwind.css` file is intentionally ignored because it is recreated by every build.

```sh
npm run build
npx playwright install chromium
npm test
```

The build produces the ignored file `assets/ui.js`. Use `npm start` to build and serve the minified version. The batch-copy API requires the Node server. A static host alone cannot validate batch copies. Tests use port 4180 and start a development server when needed.

## Vercel

[vercel.json](vercel.json) builds the client and copies the four HTML pages and `assets/` into `public/`. The [batch-copy function](api/batch-copy.js) serves `/api/batch-copy` with the same verification handler as the local server. Verification sessions and attempt limits are per instance and can reset on a cold start.

Run `vercel build --prod` to check the deployment output. Verify that `.vercel/output/static/` contains the pages and `assets/ui.js`, and that `.vercel/output/functions/api/batch-copy.func/` exists.

## Search and files

- Enter one English product description or code per line. Enter adds a line. Ctrl+Enter or Command+Enter submits up to 50 nonempty lines. Duplicates and input order are retained.
- Drop a single TXT, CSV or XLSX file up to 1 MiB, or open Upload. A file appends to the draft. Use one column or label the input column Product, Description or Code. XLSX uses the first worksheet. Store codes as text to keep leading zeros. The file stays in the browser.
- Broad product terms such as “computer” and “wool” require a choice. Select a six-digit code in the table or confirm a candidate in the single-item details.
- A refinement keeps a compatible selection. If it excludes the current code, confirm a replacement before copying. The CSV leaves unresolved code fields empty. Editing or clearing the input dismisses the previous results.
- The HS match count tracks six-digit codes on all three pages. HTS and Schedule B show a separate count of ten-digit codes that are ready, awaiting selection or absent from this edition. Copy codes includes only resolved target codes in input order. Download CSV includes every row, with separate HS and national status columns on the U.S. pages. Import the code columns as text in spreadsheet software.
- The progress bar shows how many inputs have been checked. Classify another file replaces the current list only after the new file passes validation.
- On the second batch copy, enter the characters from the verification image. Individual row copies remain independent. A successful challenge allows that copy and restarts the counter.

## Implementation

- [Catalog](src/catalog.jsx) renders the editor immediately. A failed reference request offers a retry without discarding the draft. [Lookup](src/lookup.jsx) coordinates the editor, file handling, progress and chapter browser. Direction changes transfer the draft in session storage when available.
- [Matcher](assets/app.js) and [row resolution](src/lib/queries.js) combine catalog titles, local annotations and selected codes. See [data and limitations](docs/data.md).
- [Resources](src/guide.jsx) shares the guide, business solutions, partner links, articles and [tool list](src/tools.js) across all lookups. [Local shadcn/ui components](src/components/ui/) use Tailwind utilities with the existing design system, Radix and Lucide. The semantic CSS layer remains in `assets/*.css` so the existing visual system stays unchanged while components are migrated incrementally.
- [Server](server.mjs) and [verification](scripts/verification.mjs) use a 30-minute HttpOnly session cookie, a two-minute challenge, an attempt limit and single-process memory. The endpoint receives the action and challenge fields only. For a multi-instance deployment, move the state and limits into a shared service. The browser receives public data, so this check only controls the batch-copy action.
- [Phase-one checklist](docs/phase-1-review.md) lists the PDF requirements, local checks and deployment assumptions.
