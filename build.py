from pathlib import Path
import re
from html import escape
from urllib.parse import quote
root=Path(__file__).resolve().parent/'public'
# slug, title, description, group, icon
items="""merge-pdf|Merge PDF|Combine files in the order you choose.|PDF|M4 3v5l8 5 8-5V3M12 13v8m-4-4 4 4 4-4
split-pdf|Split PDF|Save page ranges as separate files.|PDF|M12 21v-9L4 5m8 7 8-7M4 10V4h6m4 0h6v6
compress-pdf|Compress PDF|Reduce size by adjusting image quality.|PDF|M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6M3 3l6 6m6 0 6-6M3 21l6-6m6 0 6 6
compress-image|Resize image|Fit a photo or signature to a KB limit.|Images|M3 3h18v18H3zM3 17l6-6 5 5 3-3 4 4M16 7h.1
organize|Organize PDF|Preview, drag and reorder pages.|Pages|M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17h7m-3-3 3 3-3 3
rotate|Rotate PDF|Turn all pages or just a selection.|Pages|M4 10a8 8 0 1 1 2 8M4 4v6h6
remove|Remove pages|Delete unwanted pages by range.|Pages|M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7
number|Add page numbers|Number pages at the top or bottom.|Pages|M10 3 7 21m10-18-3 18M4 9h17M3 15h17
extract|Extract pages|Keep only the pages you need.|Pages|M14 4H4v16h10M9 12h12m-5-5 5 5-5 5
reverse|Reverse PDF|Flip the page order from last to first.|Pages|M3 7h17l-4-4M21 17H4l4 4
blank|Insert blank page|Add space for a note or cover sheet.|Pages|M4 2h11l5 5v15H4zM12 9v8m-4-4h8
resize|Resize PDF|Fit pages to A4, A5 or US Letter.|Pages|M4 5h12v16H4zM9 16 21 4M14 4h7v7
sheets|Two pages per sheet|Print pairs of pages on landscape A4.|Pages|M2 5h20v14H2zM12 5v14M6 10h2m8 0h2M6 14h2m8 0h2
alternate|Odd or even pages|Separate sheets for manual printing.|Pages|M3 4h7v16H3zM14 4h7v16h-7zM6 8h1m10 0h1
image-to-pdf|Image to PDF|Combine JPG and PNG photos into a PDF.|Images|M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 8h.1
pdf-to-image|PDF to image|Save PDF pages as JPG or PNG.|Images|M4 3h13v12H4zM7 21h14V7M4 13l5-5 6 6
crop-pdf|Crop PDF|Trim margins and change the visible area.|PDF|M6 2v16h16M2 6h16v16
watermark-pdf|Watermark PDF|Stamp pages with your own mark.|PDF|M12 2Q-3 20 12 22Q27 20 12 2M8 15q0 3 4 3
protect-pdf|Protect PDF|Add a password using our server.|PDF|M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3
unlock-pdf|Unlock PDF|Use your password on our server.|PDF|M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0m-4 7v3
age-calculator|Age calculator|Get your exact age on a cut-off date.|Utilities|M3 5h18v16H3zM8 3v5m8-5v5M3 11h18M8 16h2
qr-generator|QR generator|Turn a link or text into a QR code.|Utilities|M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h3v3h3v3
typing-test|Typing test|Practise spelling and typing speed.|Utilities|M2 6h20v13H2zM6 10h1m4 0h1m4 0h1M8 15h8
unicode convertor.htm|Hindi font converter|Convert Unicode to legacy Hindi fonts.|Utilities|M3 5h18M7 5v7q0 4 5 4h4M16 5v16
https://cv.convertkaro.in/|CV Builder ↗|Create a résumé on our CV site.|Utilities|M4 2h16v20H4zM8 8h4m-4 4h8m-8 4h6
https://lens.google.com/|Google Lens ↗|Read text from images on Google.|Utilities|M2 8V3h5m10 0h5v5M2 16v5h5m10 0h5v5M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0""".splitlines()
nav="""<header><div class="wrap"><a class="brand" href="index.html"><svg width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" fill="#df3028" rx="9"/><path fill="none" d="M7 12h17l-5-5m6 13H8l5 5" stroke="white" stroke-width="2.6"/></svg>Convert<span>Karo</span></a><nav><a href="index.html#tools">All tools</a><a href="about.html">About</a><a href="mailto:support@convertkaro.in?subject=ConvertKaro%20feedback">Feedback ↗</a></nav></div></header>"""
foot="""<footer class="wrap" id="about">© ConvertKaro.in <a href="https://notice-desk.onrender.com">Notice Desk ↗</a> <a href="mailto:support@convertkaro.in">support@convertkaro.in</a></footer>"""
def page(slug,title,desc,body,script):
 url='https://convertkaro.in/'+('' if slug=='index' else slug+'.html')
 extras=''.join(f'<script defer src="{name}.js"></script>' for name in ['pdf-lib.min','engine','organizer']) if slug=='organize' else ''
 (root/(slug+'.html')).write_text(f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{title} | ConvertKaro</title><meta name="description" content="{desc}"><meta name="robots" content="noindex,nofollow"><link rel="icon" href="favicon.ico"><link rel="stylesheet" href="desk.css">{extras}<script src="{script}.js" defer></script></head><body>{nav}<main class="wrap">{body}</main>{foot}</body></html>""",encoding="utf8")
cards=''
urls=['','about.html']
for line in items:
 slug,title,desc,group,path=line.split('|')
 url=slug if '.' in slug else slug+'.html'
 if group=='Pages':
  page(slug,title,desc,f"""<section class="desk" data-mode="{slug}"><small>PDF TOOLS &nbsp; / &nbsp; ON THIS DEVICE</small><h1>{title}</h1><p>{desc} Your PDF stays in this browser.</p>
  <form><label class="drop" id="drop"><strong>Choose a PDF</strong> or drop it here<input id="file" type="file" accept=".pdf,application/pdf"></label><p id="info">Up to 50 MB and 500 pages. Use an unlocked copy.</p><button type="button" id="demo">Try a sample PDF</button>
  <fieldset hidden><div id="options"></div><button class="primary" type="submit">Create PDF</button> <button id="clear" type="button">Start over</button></fieldset>
  <p role="status" id="status"></p><a hidden id="download" class="primary">Download PDF ↓</a><div hidden id="feedback"><p>Did this work for you?</p><a href="mailto:support@convertkaro.in?subject={slug}%20worked">Yes, it worked ↗</a> · <a href="mailto:support@convertkaro.in?subject={slug}%20issue&amp;body=Expected%20result%3A%20%0AActual%20result%3A%20%0ADevice%3A%20">Report a problem ↗</a><p>Opens your email app. Leave out files and personal details.</p></div></form>
  <details><summary>Before you edit</summary>Use a copy. Editing can invalidate signatures. Forms, bookmarks and links may change. Check your result before submitting it.</details>
  <p><a href="mailto:support@convertkaro.in?subject=Feedback%20on%20{slug}">Give feedback ↗</a> · Please leave out personal details and files.</p></section>""",'desk')
 if not url.startswith('https'):urls.append(quote(url))
 cards+=f'<a class="card {group}" data-group="{group}" href="{url}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{path}"/></svg><strong>{title}</strong><span>{desc}</span></a>\n'
page('index','Free PDF and image tools','Merge, compress, rotate and organise PDFs. Resize photos and signatures for online forms.',"""<section class="hero"><small>TEST SITE &nbsp; / &nbsp; USE SAMPLE FILES ONLY</small><h1>Get your files <em>ready.</em></h1><p>Edit PDFs, resize photos and prepare documents for online forms.</p><label class="find"><svg width="22" height="22" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input id="search" type="search" aria-label="Search tools" placeholder="Search for a tool, e.g. compress PDF"><kbd>/</kbd></label></section>
<section id="tools"><div class="tabs">"""+''.join(f'<button aria-pressed="{str(i==0).lower()}">{t}</button>' for i,t in enumerate(['All tools','PDF','Pages','Images','Utilities']))+"""<output></output></div><div class="grid">"""+cards+"""</div><p id="empty" hidden>No matches. <button>Clear search</button></p></section><section id="how"><h2>Where do my files go?</h2>All ten tools under Pages run in your browser. Protect and Unlock send the PDF and password to our server. Links marked ↗ open another site. Review the result before sharing.</section>""",'home')
(root/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
for file in root.glob('*.ht*'):
 for link in re.findall(r'(?:href|src)="([^"#?:]+)(?:#.*?)?"',file.read_text('utf8')):
  if not link.startswith('$') and not (root/link).exists():raise ValueError((file.name,link))
