from pathlib import Path
import re
from html import escape
from urllib.parse import quote
root=Path(__file__).resolve().parent/'public'
# slug, title, description, group, icon
import json
from shell import bar,footer,icon,assets,refresh_legacy
items="""merge-pdf|Merge PDF|Combine files in the order you choose.|PDF|merge
split-pdf|Split PDF|Save page ranges as separate files.|PDF|split
compress-pdf|Compress PDF|Shrink files by adjusting image quality.|PDF|shrink
compress-image|Resize image|Crop photos or signatures and set a size limit.|Images|image-up
organize|Organize PDF|Preview, drag and reorder pages.|Pages|layout-grid
rotate|Rotate PDF|Turn all pages or just a selection.|Pages|rotate-cw
remove|Remove pages|Delete unwanted pages by range.|Pages|trash
number|Add page numbers|Number pages at the top or bottom.|Pages|list-ordered
extract|Extract pages|Keep only the pages you need.|Pages|copy
reverse|Reverse PDF|Flip the page order from last to first.|Pages|arrow-down-up
blank|Insert blank page|Add space for a note or cover sheet.|Pages|file-plus
resize|Resize PDF|Fit pages to A4, A5 or US Letter.|Pages|scaling
sheets|Two pages per sheet|Print pairs of pages on landscape A4.|Pages|columns-2
alternate|Odd or even pages|Separate sheets for manual printing.|Pages|list-filter
image-to-pdf|Image to PDF|Combine JPG and PNG photos into a PDF.|Images|file-image
pdf-to-image|PDF to image|Save PDF pages as JPG or PNG.|Images|images
crop-pdf|Crop PDF|Trim margins and change the visible area.|PDF|crop
watermark-pdf|Watermark PDF|Position text over your PDF pages.|PDF|stamp
protect-pdf|Protect PDF|Add a password using our server.|PDF|lock-keyhole
unlock-pdf|Unlock PDF|Use your password on our server.|PDF|lock-keyhole-open
age-calculator|Age calculator|Get your exact age on a cut-off date.|Utilities|calendar-days
qr-generator|QR generator|Turn a link or text into a QR code.|Utilities|qr-code
typing-test|Typing test|Practise spelling and measure your typing speed.|Utilities|keyboard
unicode convertor.htm|Hindi font converter|Convert Unicode to Kruti Dev or 4CGandhi.|Documents|languages
word-to-pdf|Word to PDF|Save the text of a DOCX file as a PDF.|Documents|file-text
Extract Text _OCR.HTML|Extract Text from Images|Read Hindi or English text with OCR.|Images|scan-text
text-tools|Case Converter & Counter|Change letter case and count words.|Documents|case-sensitive
https://cv.convertkaro.in/|CV Builder|Create a résumé on our CV site.|Utilities|file-user
https://lens.google.com/|Google Lens|Read text from images on Google.|Utilities|scan-search""".splitlines()
nav=bar('<a class="brand" href="index.html"><svg width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" fill="#df3028" rx="9"/><path fill="none" d="M7 12h17l-5-5m6 13H8l5 5" stroke="white" stroke-width="2.6"/></svg>Convert<span>Karo</span></a>')
foot=footer()
directory=[]
def page(slug,title,desc,body,script):
 url='https://convertkaro.in/'+('' if slug=='index' else slug+'.html')
 extras=''.join(f'<script defer src="{name}.js"></script>' for name in ['organizer']) if slug=='organize' else ''
 (root/(slug+'.html')).write_text(f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{title} | ConvertKaro</title><meta name="description" content="{desc}"><meta name="robots" content="noindex,nofollow"><link rel="icon" href="favicon.ico"><link rel="stylesheet" href="desk.css">{assets}{extras}<script src="{script}.js" defer></script></head><body class="catalog">{nav}<main id="ck-main" tabindex="-1" class="wrap">{body}</main>{foot}</body></html>""",encoding="utf8")
cards=''
urls=['','about.html']
for line in items:
 slug,title,desc,group,symbol=line.split('|')
 url=slug if '.' in slug else slug+'.html'
 if group=='Pages':
  page(slug,title,desc,f"""<section class="desk" data-mode="{slug}"><small>PDF tools &nbsp; / &nbsp; On this device</small><h1>{title}</h1><p>{desc} Your PDF stays in this browser.</p>
  <form><label class="drop" id="drop">{icon('upload')}<strong>Choose a PDF</strong> <span>or drop it here</span><input aria-describedby="info" id="file" aria-label="Choose a PDF" type="file" accept=".pdf,application/pdf"></label><p id="info">Up to 50 MB and 500 pages. Use an unlocked copy.</p><button type="button" id="demo">Try a sample PDF</button>
  <fieldset hidden><legend class="ck-sr">PDF settings</legend><div id="options"></div><div class="actions"><button class="primary" type="submit">Create PDF</button> <button id="clear" type="button">Start over</button></div></fieldset>
  <progress class="busy" hidden aria-label="Processing PDF"></progress><p role="status" aria-atomic="true" id="status"></p><button hidden type="button" id="cancel">Cancel</button><a id="preview" hidden class="secondary" target="_blank" rel="noopener">Preview PDF ↗</a> <a hidden id="download" class="primary">Download PDF ↓</a><div hidden id="feedback"><p>Did this work for you?</p><a href="mailto:support@convertkaro.in?subject={slug}%20worked">Yes, it worked ↗</a> · <a href="mailto:support@convertkaro.in?subject={slug}%20issue&amp;body=Expected%20result%3A%20%0AActual%20result%3A%20%0ADevice%3A%20">Report a problem ↗</a><p>Opens your email app. Leave out files and personal details.</p></div></form>
  <details><summary>Before you edit</summary>Use a copy. Editing can invalidate signatures. Forms, bookmarks and links may change. Check your result before submitting it.</details>
  <p><a href="mailto:support@convertkaro.in?subject=Feedback%20on%20{slug}">Give feedback ↗</a> · Please leave out personal details and files.</p></section>""",'desk')
 if not url.startswith('https'):urls.append(quote(url))
 external=url.startswith('https')
 if not external:
  directory.append(dict(position=len(directory)+1,name=title,url=quote(url),**{'@type':'ListItem'}))
 arrow='arrow-up-right' if external else 'arrow-right'
 more='<span class="ck-sr"> (external site)</span>' if external else ''
 cards+=f'<a class="card {group}" data-group="{group}" href="{url}">{icon(symbol)}<strong>{escape(title)}{more}</strong><span>{escape(desc)}</span>{icon(arrow)}</a>\n'
schema=json.dumps({'@context':'https://schema.org','@type':'ItemList','name':'ConvertKaro tools','itemListElement':directory},ensure_ascii=False)
page('index','Free PDF and image tools','Merge, compress, rotate and organise PDFs. Resize photos and signatures for online forms.',"""<section class="hero"><div class="intro"><small>Test site · Use sample files only</small><h1>PDF, image &amp; <em>text tools</em></h1><p>Prepare documents, photos and signatures for work or online forms.</p></div><label class="find"><svg class="ck-icon" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><use href="icons.svg#search"/></svg><input id="search" type="search" aria-label="Search tools" placeholder="Search tools, e.g. merge PDF"><kbd aria-hidden="true">/</kbd></label></section>
<section id="tools"><div class="tabs" role="group" aria-label="Tool categories">"""+''.join(f'<button aria-pressed="{str(i==0).lower()}">{t}</button>' for i,t in enumerate(['All tools','PDF','Pages','Images','Documents','Utilities']))+"""<output aria-live="polite" aria-atomic="true"></output></div><div class="grid">"""+cards+"""</div><p id="empty" hidden>No matching tools. <button>Clear search</button></p></section><section id="how"><h2>Where do my files go?</h2>All ten tools under Pages run in your browser. Protect and Unlock send the PDF and password to our server. Diagonal arrows on tool cards open external sites. Review the result before sharing.</section><script type="application/ld+json">"""+schema+"</script>",'home')
(root/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
for file in root.iterdir():
 if file.suffix.lower() not in ['.htm','.html']:continue
 html=file.read_text('utf8')
 if 'class="legacy"' in html:
  refreshed=refresh_legacy(html)
  if refreshed!=html:file.write_text(refreshed,encoding='utf8')

 for link in re.findall(r'(?:href|src)="([^"#?:]+)(?:#.*?)?"',file.read_text('utf8')):
  if not link.startswith('$') and not link.startswith('mailto') and not (root/link).exists():raise ValueError((file.name,link))
