# CIN & LLPIN Checker

A browser-based batch checker for Indian Corporate Identity Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). Built for the FileSure take-home assignment.

## Features

- Paste one identifier per line, see a live count, or load a labeled sample batch.
- Review line-specific format errors, unrecognized reference codes, and CIN segment breakdowns. Source order, line numbers, and duplicates are preserved.
- Filter by format status and identifier type, or export all matching rows to CSV. Results are paginated and adapt to mobile.
- Editing input clears the previous results. Pasted identifiers stay in the browser.

## Architecture

React and strict TypeScript drive the interface, Tailwind CSS provides styles, and Vite produces a static bundle. [`src/domain/`](src/domain/) contains the deterministic validation engine and sourced lookup tables. [`src/components/`](src/components/) handles input and presentation, and [`src/results.ts`](src/results.ts) formats metadata and exports. Vitest tests the engine and export behavior. The app uses no backend, database, LLM, or API credentials.

## Run locally

Use Node.js 22.12 or newer (Node 22 LTS recommended) and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. For a release check, run:

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

The preview command serves the generated `dist/` locally. Linting is not configured.

## Validation and interpretation

Input is split on LF, CRLF, or CR. Blank lines are skipped. Surrounding whitespace is trimmed and only ASCII letters are uppercased. Internal whitespace and punctuation are preserved. Diagnostic positions count Unicode code points. The checker returns multiple issues when segment positions are reliable and may suggest a missing LLPIN hyphen without applying the change. Empty input and batches over 1,000 nonblank lines or 64 KiB are rejected.

| Identifier | Format and available information |
| --- | --- |
| CIN | 21 characters in six segments: `L/U`, five industry digits, two jurisdiction letters, four year digits, three classification letters, and six registration digits. The checker decodes listing, jurisdiction, incorporation year, and company classification as encoded in the CIN. It preserves leading zeros and reports unknown reference codes separately. |
| LLPIN | Three ASCII letters, a literal hyphen, and four digits. The shape identifies an LLPIN candidate. State, incorporation year, and listing are **not encoded in LLPIN**, and CIN company classification does not apply. |

**Format validity does not verify registration.** Every result reports **MCA registration not checked**. The CIN also cannot establish current listing, current registered office, or current entity status. Use [MCA Master Data](https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html) to check official records.

## Domain sources

- [Government ASI instruction manual, §3.3.3](https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/asi_instruction_manual_1.pdf#page=24) for CIN structure and legacy classification codes. [MCA's STK-5 notice](https://www.mca.gov.in/Ministry/pdf/STK5ListOfCOSearchable.pdf#page=79) provides an `OPC` example, and [Maharashtra Act XV of 2021](https://bombayhighcourt.gov.in/bhc/libweb/legislation/acts/2021.15.pdf#page=4) shows `NPL` for a Section 8 company.
- [CIN-specific practitioner table](https://ofinlegal.com/tools-calculators/cin-llpin-lookup/#state-codes-in-a-cin) for jurisdiction labels, cross-referenced with [MCA's Telangana recoding notice](https://www.mca.gov.in/Ministry/pdf/Monthly_Newsletter_June_2014.pdf#page=2) and an [official Ladakh publication showing `LH`](https://cdnbbsr.s3waas.gov.in/s395192c98732387165bf8e396c0f2dad2/uploads/2023/09/20230927302296646.pdf#page=1).
- [MCA's Form 3 LLP examples](https://mca.gov.in/content/dam/mca/pdf/Revised-Filing-Steps-and-FAQs-of-Form-3-LLP-20230607.pdf#page=4) and [published LLP identifiers](https://www.mca.gov.in/Ministry/pdf/ListLLProcKerala_11062018.pdf#page=1) for the displayed LLPIN structure.

## Known limitations

- Reference tables are non-exhaustive. For example, MCA publishes [CINs using `PN` for Pune, Maharashtra](https://www.mca.gov.in/MCA21/dca/EES_Companies_List/List_of_companies_from_LTOQ.pdf#page=8). This version reports `PN` as unrecognized while preserving its format result.
- The year check rejects `0000` and future years. It uses no minimum historical year, industry-code membership check, or LLPIN checksum. Heavily malformed inputs may receive a generic format error.
- Edit-line selects the source text, but late lines may require scrolling within the editor. CSV protects common formula prefixes. Desktop spreadsheet import and save/reopen behavior has not been verified.

## Publish and deploy

Create an empty **public** repository on GitHub. From this project folder, initialize the source repository and stage the files explicitly. Review the staged list before committing:

```sh
git init -b main
git add .gitignore .github README.md index.html package.json package-lock.json src tsconfig.json vite.config.ts
git diff --cached --name-only
git commit -m "Submit CIN and LLPIN checker"
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Use your GitHub account's normal authentication. Keep credentials, private input, conversations, `node_modules/`, and local build output outside the public source tree. See [GitHub's guide to publishing existing code](https://docs.github.com/en/repositories/creating-and-managing-repositories/adding-locally-hosted-code-to-github).

- **Vercel:** Import the public GitHub repository into a [Vercel Hobby project](https://vercel.com/docs/plans/hobby) for a personal submission. Use the **Vite** preset, root directory `.`, Node.js **22.x**, install command `npm ci`, build command `npm run build`, and output directory `dist`. Leave environment variables empty. [Vercel's Vite guide](https://vercel.com/docs/frameworks/frontend/vite)
- **GitHub Pages:** Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. In **Actions → Deploy to GitHub Pages → Run workflow**, choose `main`. The [manual workflow](.github/workflows/pages.yml) builds and publishes `dist/`. Vite's relative asset paths support the repository subpath. [GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

Open the repository and production URLs in a signed-out browser. On the live site, check a well-formed CIN and LLPIN, the malformed `ABC0007`, and the mixed sample on desktop and mobile. Confirm that the results distinguish format from registration and that phone-width content fits without horizontal scrolling.
