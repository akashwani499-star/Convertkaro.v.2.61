"""Shared static shell. Generated pages work before JS runs."""
from html import escape
import re

def icon(name):
    return f'<svg class="ck-icon" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><use href="icons.svg#{name}"/></svg>'

def bar(brand,action=''):
    links = ('<a href="index.html#tools">All tools</a><a href="index.html#how">How it works</a>'
             '<a href="about.html">About</a><a href="mailto:support@convertkaro.in?subject=ConvertKaro%20feedback">Feedback</a>')
    return f"""<a href="#ck-main" class="ck-skip">Skip to content</a>
<header class="ck-bar"><div class="ck-inner">{brand}
<button class="ck-toggle" type="button" hidden aria-expanded="false" aria-controls="ck-links">{icon('menu')} Menu</button>
<nav id="ck-links" aria-label="Main">{links}{action}</nav></div></header>"""

def footer():
    return """<footer class="ck-foot" id="about"><div class="ck-inner">
<span>© ConvertKaro.in · Made in India</span><a href="index.html#tools">All tools</a>
<a href="https://notice-desk.onrender.com">Notice Desk ↗</a>
<a href="mailto:support@convertkaro.in">support@convertkaro.in</a></div></footer>"""

assets = '<link rel="stylesheet" href="ui.css"><script defer src="ui.js"></script>'

def refresh_legacy(html):
    """Regenerate only the shared chrome, leaving tool markup intact."""
    brand=re.search(r'<a [^>]*class="logo".*?</a>',html,re.S)[0]
    action=re.search(r'<(a|label|button) [^>]*class="nav-cta".*?</\1>',html,re.S)
    start=html.index('<a href="#ck-main" class="ck-skip">')
    end=html.index('</header>',start)+len('</header>')
    return re.sub(r'<footer class="ck-foot".*?</footer>',footer(),html[:start]+bar(brand,action[0] if action else '')+html[end:],flags=re.S)
