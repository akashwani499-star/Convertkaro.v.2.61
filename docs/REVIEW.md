# ConvertKaro design review
21 December 2026 · [Baseline audit and complete route list](UI-AUDIT.md) · [Code changes](https://github.com/akashwani499-star/Convertkaro.v.2.61/compare/4098d5b...dev/ui-audit-261)

**Decision** Ready for branch review. Hold deployment. The Render sandbox still serves the original build.

## What changed for visitors

|Viewpoint|Before|Development branch|
|---|---|---|
|First visit|26 entries, internal OCR, Word and Text missing from the catalogue|29 entries, 27 in-app tools plus two external destinations. Search and categories share a compact header area. The tool name and one sentence explain the task.|
|Returning visitor|Rebuilding a search after navigation was easy to do by accident|Back restores the search and category using browser history. Slash focuses search. Hindi aliases include हिंदी and हस्ताक्षर. Empty results offer a reset.|
|Phone|Merge action crowded the logo at 320px, Word had little space for its title and picker|One 68px sticky bar, keyboard disclosure, compact tool rows, wrapped categories and narrower gutters. The second visual pass removed an 88px inline breadcrumb offset on Word.|
|Design|Unrelated emoji and inconsistent type compete with labels|Local Lucide sprite, consistent stroke and sizing for catalogue, titles and shared controls. Merge uses joining paths, compression uses inward arrows, image resizing has an image cue, and Hindi uses languages. Keep labels. Older specialized actions still include their own inline controls.|
|Engineering|Repeated navigation, missing Word input, redundant PDF library loading|Build-time shell and reusable upload, processing, cancellation and result states for ten Pages tools. Word has a working file input and plain text preview. The organizer avoids a 525,099-byte uncompressed main-page script reference. Caching affects actual network savings.|
|Keyboard and low vision|Missing main landmarks on 12 pages, inconsistent focus and missing form names|Skip link, focus outlines, named controls, status regions and keyboard menu. Legacy #888 small print is still below AA by owner instruction.|

## Design decisions

The catalogue leads with the job. Choose All tools, PDF, Pages, Images, Documents or Utilities. Pages groups the ten page operations within PDF. Search narrows the current category. The support footer retains Notice Desk. About opens the dedicated page, and the former index.html#about fragment still resolves at the footer. All original HTML paths remain, including mixed-case OCR and the space in the Hindi converter URL.

Select a file, configure it, run the action and review the result. Pages offers a sample PDF, a local preview link and a named download. The organizer accepts drag reordering or typed page order. Protect uses a pending state without an invented countdown. Text, typing, age and QR keep their own workflows. Word extracts text only, so images and document layout are omitted. Filenames, copy and output formatting still need checks with representative customer files.

**Type inventory.** Original CSS used Plus Jakarta Sans, Instrument Serif, Segoe UI, Helvetica, Arial, generic monospace and document-specific Kruti Dev. Static declarations included 9–20px, 22–24px, 26, 28, 30, 32, 34, 36, 38, 40, 42, 45 and 48px, fluid maxima up to 65px and 11pt document text. Weights ranged from 300 to 800 plus bold. Unitless leading included 0, 1, 1.1, 1.12, 1.2, 1.4–1.8 and 2. Tracking ranged from −1.5px to 3px, with normal and relative values from −0.055em to 0.1em. These are declared styles, including exceptions, rather than a guarantee that every font loaded.

Shared UI uses local Inter, Segoe UI, Nirmala UI, Noto Sans Devanagari, Noto Sans, Arial and system fallbacks. No new remote font dependency. Keep document and conversion fonts separate. Aim for 14px supporting text, 16px body, 18–20px tool labels and compact fluid headings. Legacy tool titles use 28–38px, 1.18 leading. Use the spacing and surface tokens in [the audit](UI-AUDIT.md). Existing light and warm surfaces, two original marks and gradients remain. The comparison found no new hex, RGB(A) or linear-gradient values in the HTML/CSS set. This checks declarations, not pixel equality across devices.

**Benchmarks.** [Acrobat](https://www.adobe.com/acrobat/online.html) and [Smallpdf](https://smallpdf.com/) informed short action labels and a clear first action. [iLovePDF](https://www.ilovepdf.com/) and [PDF24](https://tools.pdf24.org/en/) informed grouping and scanability across a broad catalogue. [Linear](https://linear.app/docs) and [Notion](https://www.notion.com/help) informed keyboard search, restrained headings and contextual help. The layout follows ConvertKaro’s own catalogue, language and file tasks. [Icon license](../public/LUCIDE-LICENSE.txt).

## Implementation map

- [build.py](../build.py) and [shell.py](../shell.py) generate the catalogue, Pages forms, navigation and footer. Run `python -B build.py` from the repository root after template edits.
- [ui.css](../public/ui.css), [legacy.css](../public/legacy.css) and [ui.js](../public/ui.js) coordinate sizing, focus, mobile navigation, pickers and password controls.
- [home.js](../public/home.js) filters the registry. [desk.js](../public/desk.js) handles processing and results. The API server, engine, favicon, original style.css and desk.css match baseline file hashes.
- The catalogue emits ItemList data for internal tools. Crop PDF gained a missing description after the initial run. Preserve staging noindex. Verify canonical URLs on the approved production host before enabling indexing.

## Verification

[Passing GitHub Actions job and screenshots](https://github.com/akashwani499-star/Convertkaro.v.2.61/actions/runs/50764634106) · [Browser tests](../qa/browser.cjs) · [Tested code a6d3707](https://github.com/akashwani499-star/Convertkaro.v.2.61/tree/a6d37071b41b08435943f66ab4fbebb271422687)

|Check|Result|
|---|---|
|Engine and API|14 passed. Includes wrong password, invalid data, origin checks and oversize rejection.|
|Responsive sweep|174 of 174 passed. All 29 HTML routes at 320, 375, 768, 1024, 1440 and 1920 CSS pixels.|
|Browser tasks|17 passed plus one lab capture. Search, reset, Hindi aliases, Back, English case change with Hindi preserved, all ten Pages sample downloads parsed and counted, two-file merge producing six pages, keyboard DOCX chooser, plain text DOCX preview and PDF download, broken PDF recovery and Protect → Unlock round trip.|
|Interaction details|Organizer drag put page three first. Rotate rejected an invalid range and the downloaded second page was rotated 90 degrees. The preview link was visible. Output appearance and text fidelity were not pixel-tested.|

### Homepage performance

Single synthetic sample per width on an unthrottled Linux GitHub runner, local Docker origin, headless Chrome and web-vitals 5.1.0. Click the search field, type “rotate” and press Escape. The desktop sample followed the narrow sample in the same browser context. These measurements exclude Render startup and real mobile network conditions. They cannot establish live p75 or a Lighthouse score.

|CSS width|LCP|Interaction sample (INP)|CLS|
|---|---:|---:|---:|
|375px|148 ms|16 ms|0|
|1440px|40 ms|24 ms|0|

### What the results establish

The responsive test visits every HTML route, resizes to each width and checks document overflow, visible bounds, sticky placement, header height, title, description, headings, landmarks and the presence of form names. It opens the menu and tests Escape at 320px. The longest spelling word is forced into the prompt after a previous randomized run exposed overflow on narrow phones. An independent static pass found no duplicate literal IDs or unresolved local anchor destinations. Rebuilding twice produced identical public files.

Screenshots cover 375px and 1440px in headless Chrome at normal zoom and device scale factor 1. Visual review used reduced contact sheets of the top of each page. Full-page JPEGs, layout JSON and issues are in the review artifact for two days. Screenshots show both families retaining their familiar surfaces. The mobile list makes the action and description readable without a second column. The legacy upload panels remain wider than Pages on desktop. This leaves room for multi-file workflows. No exhaustive manual review of below-fold content, zoom levels or every configured output state was performed.

### Open release work

|Priority|Scope and impact|Decision and verification needed|
|---|---|---|
|High|Small legacy #888 captions remain difficult to read. The brand color lock prevents declaring AA.|Preserve the colors as instructed. Review contrast again before any accessibility claim. Check screen readers, zoom, forced colors and keyboard task completion on physical devices.|
|High|Real conversions can differ from synthetic fixtures. Some legacy tools load libraries or language models from third parties.|Validate OCR accuracy and model loading, Hindi conjuncts and print fonts, TIFF/CMYK, split ZIP, image quality, cropping, stamping, QR scanning, age and typing outcomes, complex and large files. Verify cancellation, bad input and low-memory behavior on mobile. Only the workflows named above have end-to-end evidence.|
|High|PDF protection operations send content and a password to the server. External destinations have independent behavior.|Use disposable samples. Review production retention, server logging, availability and privacy wording before launch. Notice Desk, Lens and CV Builder links are retained. No external-service transaction was performed.|
|Medium|Fast local timings cannot establish real-user performance or free-host cold-start behavior.|After approval, measure at the deployed origin with representative devices, cache conditions and network latency. Compare field p75 to LCP ≤2.5s, INP ≤200ms and CLS ≤0.1.|
|Medium|No moderated usability sessions or real feedback were collected on this branch.|With approval, ask a first-time mobile user to reorder three pages, a returning user to find Hindi conversion and a keyboard user to recover from a bad file. Record task completion and confusion without collecting document contents.|

Do not merge, enable indexing or release from this report. The workflow runs only on the development branch and does not deploy.
