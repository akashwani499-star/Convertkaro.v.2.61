# Compress PDF · 22 December 2026

[First passing compression test](https://github.com/akashwani499-star/Convertkaro.v.2.61/actions/runs/50873989475) · [Test source](../qa/browser.cjs)

The previous compressor rendered every page as a JPEG at 0.8 to 1.2 times its PDF point dimensions. It replaced selectable text and links with pixels, downloaded even larger results and displayed fixed savings estimates before reading the file.

The default now packs unfiltered streams and optimizes supported embedded RGB JPEGs in a local worker. It preserves the existing page tree. Keep image quality skips JPEG re-encoding. Image-only copy retains the previous raster strategy as an explicit choice with a warning. All modes compare byte counts before offering a download. When no space is saved, preview and download point to the original file. No server upload or paid API is involved.

## Reproducible test

One synthetic 600 × 700 point page, 614,969 bytes. A high-quality patterned JPEG, a short text line, URI annotation and 5,000 repeated graphics-state operations exercise different paths. These results describe this fixture only.

|Mode|Output bytes|Reduction|Checks|
|---|---:|---:|---|
|Optimize photos and keep text|108,584|82.3%|Searchable text and link destination retained, JPEG smaller|
|Keep image quality|594,495|3.3%|Searchable text and link retained, JPEG bytes identical|
|Image-only copy|56,855|90.8%|No extractable text, original page dimensions retained|

Chrome downloads were reopened with pdf-lib and text was extracted with PDF.js. A tiny PDF returned byte-for-byte unchanged in image-only mode. An invalid file was rejected before retrying with the valid fixture. The test checks 320px document width with a long filename, loaded controls and results. The full layout sweep covers 29 routes at six widths.

## Limits

50 MB and 500 pages are input limits, not guarantees of available device memory. JPEG optimization skips uncommon encodings, masked images, non-DeviceRGB colors, images over 12 megapixels and streams under 4 KB. Unsupported codecs can reduce savings. Saving can change file structure and invalidate signatures. Use unsigned copies. Signed-file detection is best effort. Check print color, small text, forms, bookmarks and tagged output with representative files before production. There is no guaranteed target size or measured visual fidelity score.
