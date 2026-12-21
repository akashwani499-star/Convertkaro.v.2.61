# ConvertKaro test site

Isolated staging build. Use synthetic documents and disposable passwords only. A private repository does not make a Render URL private. Leave the production domains unchanged.

## Run

Use Node 24 and qpdf. Run `npm ci --prefix api --ignore-scripts`, then `node api/server.js`. Open http://localhost:3000. Set QPDF_PATH if qpdf is outside PATH. Run `python build.py` to regenerate the home and page tools. Generated HTML is included. Build the Docker image to include the local PDF.js 5.4.624 thumbnail renderer. Starting Node alone leaves numbered tiles as a fallback.

## Verify

Run `node --test test.cjs` for the PDF engine. Set TEST_API=1 to include the in-process upload and qpdf tests. Docker runs both before starting. In a browser, check search, file selection, output, cancellation by replacing a file, mobile layout, and server round trip. Check /healthz. Older tools depend on external CDNs.

## Render

One free Docker web service. Use render.yaml. No persistent disk or database. The origin defaults to RENDER_EXTERNAL_URL. Set ALLOWED_ORIGINS only if staging uses another URL. Protect and Unlock use relative URLs. Check the selected plan and usage limits before deploying. Roll back by redeploying the previous passing commit.

## Feedback

The email link opens a draft for the tester. Record tool, device, expected outcome and actual outcome without original files or passwords. Confirm the support mailbox works before inviting testers. Reproduce issues with synthetic data, add regression tests and deploy a passing commit. No feedback is sent automatically.
