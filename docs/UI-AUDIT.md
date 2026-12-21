# ConvertKaro | Interface audit
21 December 2026 · [Live baseline](https://convertkaro-sandbox.onrender.com/index.html) · [source 4098d5b](https://github.com/akashwani499-star/Convertkaro.v.2.61/tree/4098d5b6157229738ff12e7e0f8ebdd8ef06453d)

## Scope and release decision
The live review visited all 29 HTML routes, including three reachable only by direct URL from the inventory. The root serves index.html. The repository and local Git tree matched before editing. External destinations (Lens, Notice Desk and CV Builder) are links, outside the application under test. The service intentionally sends noindex. Keep that behavior on staging. Do not ship to production until remaining accessibility, real-file and performance checks are resolved.

## Confirmed issues in priority order
Evidence comes from rendered pages and the source at the baseline commit. A source defect is distinguished from a browser observation. Severity reflects the cost of interruption to the task.

|Priority|Area and evidence|Problem and user impact|Recommended action|Implementation|
|---|---|---|---|---|
|High|Word to PDF, source|Label and event listener target fileInput, which does not exist. Clicking cannot select a DOCX and initialization can throw.|Restore selection and describe plain-text output before upload.|Add the matching DOCX input, check extensions without case sensitivity, retain Mammoth and html2pdf.|
|High|Header, browser at 320px|Merge upload CTA sits against the wordmark and wraps to three lines. The mobile homepage hides All tools and About.|Give navigation its own stable row. Keep upload in reach.|Use a 68px sticky shell, desktop links, a keyboard disclosure, and keep tool-specific shortcuts in the disclosure.|
|High|Homepage and all ten Pages tools, computed styles|Their 73px static header scrolls away. Other pages have a 68px fixed bar with hand-set offsets. Long flows lose a predictable return path.|Keep navigation available without covering anchors.|Replace per-page positioning with in-flow sticky layout, a skip target, and scroll padding.|
|High|Upload areas, source|Several pickers use a label or clickable div and a hidden input. Tab users cannot reliably reach the chooser.|Make every primary picker operable with Enter and Space.|Reuse the current input and handlers, use native buttons where present and keyboard activation for the associated labels.|
|High|Protect PDF, source|The progress timer adds eight points per tick without server feedback. A large upload appears nearly finished immediately.|Only announce observed states.|Use a pending message and indeterminate affordance until the response. Remove the artificial delay and keep errors actionable.|
|High|Legacy captions and hints, CSS|Normal #888 text on #f8f7f4 is 3.31 to 1 and on white is 3.54 to 1. Readers with low vision can miss instructions.|Get approval before recoloring. Do not claim AA.|Owner confirmed all original values must remain. Track focus and contrast separately.|
|High|Forms and results, DOM|Unassociated fields include ranges, dates, QR options and passwords. Toast and progress elements lack reliable live semantics.|Name controls and announce important changes.|Associate labels or supply names, expose status, link results with the corresponding download and avoid repeatedly reading percentages.|
|High|Privacy and accuracy, source|“100% private” on Merge and “100% accuracy” on Hindi suggest guarantees. Word discloses formatting loss late.|Describe concrete processing boundaries and limitations.|Keep server warnings. Distinguish local tools, external links, text-only conversion and user review.|
|Medium|Catalogue, rendered and source|OCR, Word and Text tools exist but are absent from the 26 cards. External Lens is easier to find than internal OCR.|Index internal tools and preserve external integrations.|Generate cards from the existing registry, include common synonyms, label outside services and retain the Pages filter.|
|Medium|Search, source|Search reads innerText for each card on each keystroke, mixes URL fragments into matches and hides the result count on small screens. Slash intercepts modifier combinations.|Make filtering predictable, responsive and reversible.|Cache normalized names and synonyms, use aria-pressed and a live count, a reset button and browser history state.|
|Medium|Landmarks and footer, DOM|12 pages lack main. Word and Text have no footer. Other footers vary in links and spacing.|Provide consistent orientation and cross-links.|Generate the shared shell at build time, one main target, preserve the original marks, existing CTA actions, About and Notice Desk.|
|Medium|Word mobile, 320px screenshot|Nested padding plus the hero icon squeeze text and break the DOCX action across three lines.|Recover useful width on phones.|Use one gutter, flexible columns and a compact heading at narrow sizes.|
|Medium|New PDF tools, source|After processing, download is below changing controls. The first sample can demonstrate more than the empty state. A running job cannot be stopped directly.|Clarify stages and recovery without false percentages.|Provide an announced work state and cancel/reset, meaningful download details and a local output preview link.|
|Medium|Performance, source|The organizer loads the full pdf-lib bundle in the main document as well as the worker even for a visitor who never selects a file. No field telemetry was found in this review.|Avoid unnecessary startup work.|Generate sample bytes once in the worker and reuse them for thumbnails. Keep preview rendering lazy.|
|Low|Metadata, source|No catalogue structured data, inconsistent legacy naming and staging-only URLs.|Describe the listed tools without claiming rankings or indexing.|Generate a relative ItemList and page metadata, preserve robots exclusions on this service.|
|Low|Interaction, CSS|Cards depend on hover, animations have no shared reduced-motion rule, and outline styles vary.|Offer an equivalent focus state.|Use an existing ink outline with offset, reduced-motion media query and accessible touch sizes.|

## Route coverage
Each row lists observed content and the review focus. Visit does not mean every conversion variant passed. The last column is a regression check, not an assertion of success.

|Route|Observed component or task|Check|
|---|---|---|
|index.html|Catalogue, filters, search|Mobile menu, count, reset, Back, external links|
|about.html|Story, contact, tools|Preserve links, heading and layout|
|merge-pdf.html|File list, reorder|Keyboard upload, two-file order and download|
|split-pdf.html|Ranges|Invalid input, ZIP and alternate modes|
|compress-pdf.html|Quality slider|Page-based progress and file size comparison|
|compress-image.html|Photo and signature editor|Dimensions, KB target and save|
|organize.html|Thumbnails|Drag, buttons, reset, duplicate order|
|rotate.html|Direction and ranges|Reject page 4 of 3, rotate page 2|
|remove.html|Deletion range|Prevent an empty result|
|number.html|Position|Placement on rotated pages|
|extract.html|Selection|Nonconsecutive pages|
|reverse.html|Whole-file action|Last page first|
|blank.html|Insertion index|Cover at zero|
|resize.html|Paper choice|A4 dimensions and content warning|
|sheets.html|Two-up A4|Odd last sheet|
|alternate.html|Parity|Odd and even results|
|image-to-pdf.html|Size and margins|Photos, keyboard picker, download|
|pdf-to-image.html|DPI, quality, range|ZIP, preview, DPI controls|
|crop-pdf.html|Crop workspace|Canvas sizing and touch|
|watermark-pdf.html|Text and sliders|Arabic or Indic font support requires separate file QA|
|protect-pdf.html|Password, server progress|No timer, wrong input, round trip|
|unlock-pdf.html|Password, server response|Retry after wrong password|
|age-calculator.html|Two dates|Keyboard date entry and leap dates|
|qr-generator.html|Text and Wi-Fi|Switch form, generate and save|
|typing-test.html|Typing and spelling|Preserve timer, restart and focus|
|unicode convertor.htm|Hindi and legacy text|Keep font-specific output, verify conjuncts manually|
|text-tools.html|Text transformation|Counter, case and copy|
|word-to-pdf.html|DOCX upload|Restore picker, disclose formatting loss|
|Extract Text _OCR.HTML|Image and language|Model download, language choice, copy|

## Approved design system and implementation plan
Two existing surfaces are visible. Retain both. Do not replace either logo with the other. The geometric SVG belongs to the catalogue and Pages tools. The image mark and .in wordmark belong to legacy tools. Keep gradients and per-tool accent declarations at their source.

|Role|Catalogue and Pages, desk.css|Legacy, style.css and inline CSS|
|---|---|---|
|Page / panel|#f9fafc / white|#f8f7f4 / #ffffff|
|Ink / muted|#191d2b / #596376|#141414 / #3d3d3d / #888|
|Action / hover|#d82d27 / #ac2019|#e02b20 / #c4231a|
|Border|#e1e4eb|#e4e2dc|
|Accents|#4352c7 on #eeefff, #00785d on #def8ee, #965200 on #fff3da|#2d8a4e on #edf7f1, rgba(224,43,32,0.07)|
|Mark|#df3028 SVG|favicon.ico and existing red suffix|

Keep the source marks and document-specific fonts. Use 4, 8, 12, 16, 24, 32 and 48px spacing, readable line height for Devanagari, 14px supporting copy, 16px body, 18–20px cards and scalable headings. Use 44px primary actions where practical. Keep dense organizer controls above the 24px minimum.

1. Generate shared HTML in build.py and a shell helper, with static navigation and useful no-script links. Retain direct tool URLs. Home → search / category → tool. At any point return through All tools. Keep support and external services in the footer.
2. Share interaction rules in ui.css and ui.js. Limit tool-specific styling to layout and accessible states. Keep the existing backend, API contracts, conversion engines and output formats.
3. Keep upload, options, processing, result and download visible when relevant. Do not force a file workflow on a calculator, typing game or text utility. Preserve local processing for Pages.
4. Verify generated markup, original links, colors, scripts, algorithms and browser workflows. Keep changes on dev/ui-audit-261. No deployment or merge without approval.

## Evidence limits
The initial browser survey used mixed desktop viewports. Only actual 320px screenshots and measured widths are described as mobile observations. Field LCP, INP and CLS are not derivable from source size. Test results and release gates are recorded in [Review](REVIEW.md).
