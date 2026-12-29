"""Render the public children of Copper Vine's Blog document into static Pages routes."""
import concurrent.futures
import hashlib
import json
import math
import os
import re
from datetime import datetime
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from lxml import html

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1]
BLOG = SITE / 'blog'
PARENT = 'B5uqXpmD9EHLPa2Bc'
routes = json.loads((HERE / 'slugs.json').read_text())
legacy = {'www.coppervinepropertymanagement.com', 'coppervinepropertymanagement.com',
          'www.westminsterpropertymanagementinc.com', 'westminsterpropertymanagementinc.com'}
allowed = set('p h2 h3 h4 h5 h6 a ul ol li strong b em i blockquote br img table tbody thead tr td th figure figcaption hr sup sub'.split())


def fetch_doc(doc_id):
    req = Request('https://core-api.getaptly.com/api/knowledge/' + doc_id,
                  headers={'x-token': os.environ['APTLY_API_KEY']})
    with urlopen(req, timeout=45) as response:
        return json.load(response)


def image_url(url):
    parts = urlsplit(url)
    if parts.scheme != 'https':
        return ''
    if parts.hostname not in legacy:
        return url
    ext = Path(parts.path).suffix.lower()
    if ext not in {'.webp', '.jpg', '.jpeg', '.png', '.gif', '.avif'}:
        return ''
    filename = hashlib.sha256(url.encode()).hexdigest()[:16] + ext
    dest = SITE / 'assets' / 'blog' / filename
    dest.parent.mkdir(exist_ok=True)
    if not dest.exists():
        with urlopen(url, timeout=45) as response:
            if not response.headers.get_content_type().startswith('image/'):
                raise ValueError('Expected article image: ' + url)
            dest.write_bytes(response.read())
    return '../assets/blog/' + filename


HERO_ART = {
    "denver-rental-market-update-2026-what-owners-need-to-know": [
        "blog/market-engraving.webp",
        "A rental sign stands among Denver bungalows near new apartment construction."
    ],
    "navigating-real-estate-financing-options-and-considerations": [
        "blog/financing-engraving.webp",
        "House keys on mortgage paperwork beside an adding machine."
    ],
    "professional-property-management-vs-self-management-weighing-the-value-and-costs": [
        "blog/management-engraving.webp",
        "A homeowner and a property manager review a checklist on a bungalow porch."
    ],
    "the-role-of-property-managers-in-ensuring-legal-compliance-for-colorado-rental-property": [
        "blog/compliance-engraving.webp",
        "A property manager checks a smoke detector during a rental inspection."
    ],
    "what-denver-landlords-need-to-know-about-move-out-letters": [
        "blog/letters-engraving.webp",
        "A move-out letter, envelope, and house keys beside packed moving boxes."
    ]
}


def article(doc, published_slugs):
    body = html.fragment_fromstring(doc['html'], create_parent='div')
    for el in list(body.iterdescendants()):
        if el.tag in ('script', 'style', 'iframe') or not isinstance(el.tag, str):
            el.drop_tree()
            continue
        if el.tag == 'h1':
            el.tag = 'h2'
        if el.tag not in allowed:
            el.drop_tag()
            continue
        attrs = dict(el.attrib)
        el.attrib.clear()
        if el.tag == 'img':
            src = image_url(attrs.get('src', ''))
            if src:
                el.attrib.update({'src': src, 'alt': attrs.get('alt', ''), 'loading': 'lazy'})
            else:
                el.drop_tree()
        elif el.tag == 'a':
            href = attrs.get('href', '')
            url = urlsplit(href)
            if url.hostname in legacy or href.startswith('/'):
                path = url.path.strip('/')
                if path.startswith('blog/') and path[5:] in published_slugs:
                    href = path[5:] + '.html'
                elif path == 'blog':
                    href = 'index.html'
                elif (SITE / (path + '.html')).is_file() and '/' not in path:
                    href = '../' + path + '.html'
                elif not path:
                    href = '../index.html'
                else:
                    href = ''
            elif url.scheme not in ('https','http','mailto','tel'):
                href = ''
            if href:
                el.set('href', href)
            else:
                el.drop_tag()
    byline = ''
    first = body.find('p')
    if first is not None and first.text_content().strip().startswith('By '):
        byline = first.text_content().strip()
        first.drop_tree()
    images = body.xpath('.//img')
    src = images[0].get('src') if images else ''
    alt = images[0].get('alt') if images else ''
    if images:
        images[0].drop_tree()
    artwork = HERO_ART.get(routes[doc['_id']])
    if artwork:
        filename, alt = artwork
        src = '../assets/' + filename
    for p in body.xpath('.//p'):
        if not p.text_content().strip() and not p.xpath('.//img'):
            p.drop_tree()
    text = ' '.join(body.text_content().split())
    excerpt = next((' '.join(p.text_content().split()) for p in body.xpath('./p') if len(p.text_content().strip()) > 40), text)
    if len(excerpt)>154:
        excerpt=excerpt[:151].rsplit(' ',1)[0]+'…'
    title = doc['name']
    topic = 'Maintenance' if re.search(r'maintenance|repair|winter|inspection',title,re.I) else 'Leasing' if re.search(r'lease|leasing|tenant|screening|vacancy',title,re.I) else 'Owner insights'
    date = re.search(r'([A-Z][a-z]+ \d{1,2}, \d{4})',byline)
    return dict(title=title, slug=routes[doc['_id']], topic=topic, byline=byline,
                date=datetime.strptime(date[1],'%B %d, %Y') if date else datetime.fromisoformat(doc['createdAt'][:10]),
                excerpt=excerpt, minutes=max(1,math.ceil(len(text.split())/220)), src=src, alt=alt,
                body=''.join(html.tostring(el, encoding='unicode') for el in body))


def render(docs, file_preview=False):
    public = [d for d in docs if d.get('parentId') == PARENT and d.get('accessType') == 'public' and not d.get('archived') and not d.get('isPrivate')]
    for d in public:
        if d['_id'] not in routes:
            prefix = re.sub('[^a-z0-9]+','-',d['name'].lower()).strip('-') or 'article'
            routes[d['_id']] = prefix if prefix not in routes.values() else prefix+'-'+d['_id']
    (HERE/'slugs.json').write_text(json.dumps(routes,indent=2,sort_keys=True)+'\n')
    retired = set(json.loads((HERE / "retired.json").read_text()))
    public = [d for d in public if routes[d["_id"]] not in retired]
    published = {routes[d['_id']] for d in public}
    posts = sorted((article(d,published) for d in public),key=lambda a:a['date'],reverse=True)
    BLOG.mkdir(exist_ok=True)
    shell = (SITE/'careers.html').read_text()
    def nested(part):
        return re.sub(r'(href|src)="(?!https?:|tel:|#|/)([^"]+)"',r'\1="../\2"',part)
    header = nested(re.search(r'<header\b.*?</header>',shell,re.S)[0])
    footer = nested(re.search(r'<footer\b.*?</footer>',shell,re.S)[0])
    def page(name,desc,main):
        markup = f'''<!doctype html><html lang="en"><head><link rel="stylesheet" href="../accessibility.css"><script src="../accessibility.js"></script><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(name)} | Copper Vine</title><meta name="description" content="{escape(desc,quote=True)}"><link rel="stylesheet" href="../homepage.css"><link rel="stylesheet" href="../journal.css"><script defer src="../navigation.js"></script></head><body>{header}<main id="home" class="journal">{main}</main>{footer}</body></html>'''
        if file_preview:
            return markup
        # Point hosted navigation directly at canonical clean URLs.
        return re.sub(r'href="([^":#?]*)\.html(?=[#"])', lambda m: 'href="' + (m[1][:-5] or './' if m[1].endswith('index') else m[1]), markup)
    def card(a):
        art = a['src'] or '../assets/'+{'Maintenance':'maintenance.webp','Leasing':'tenant-screening.webp','Owner insights':'owners-office.jpg'}[a['topic']]
        return f'''<a class="story-card" data-topic="{a['topic']}" href="{a['slug']}.html"><img src="{escape(art)}" alt="" loading="lazy"><div><small>{a['topic']} · {a['minutes']} min read</small><h3>{escape(a['title'])}</h3><p>{escape(a['excerpt'])}</p></div></a>'''
    intro='Practical guidance from Copper Vine on leasing, caring for a rental, and managing a home in the Denver metro.'
    filters=''.join(f'<button type="button" aria-pressed="{str(t=="All stories").lower()}">{t}</button>' for t in ['All stories', *sorted({a['topic'] for a in posts})])
    index=f'''<section class="journal-hero"><div><small>The Copper Vine Journal</small><h1>Notes from the<br>Front Range</h1><p>{intro}</p><a class="button" href="#stories">Explore the journal ↓</a></div></section><div class="journal-width"><p class="trail"><a href="../index.html">Home</a> / Blog</p><section id="stories"><div class="journal-tools"><h2>Latest stories</h2><input hidden type="search" aria-label="Search articles" placeholder="Search articles"></div><div hidden class="journal-filters">{filters}</div><p role="status" class="result-status"></p><div class="stories-grid">{''.join(map(card,posts))}</div></section></div><script defer src="../journal.js"></script>'''
    (BLOG/'index.html').write_text(page('Blog',intro,index))
    for a in posts:
        hero=f'<img class="article-art" src="{escape(a["src"])}" alt="{escape(a["alt"])}">' if a['src'] else ''
        related=sorted((p for p in posts if p!=a),key=lambda p:p['topic']!=a['topic'])[:2]
        main=f'''<div class="journal-width detail"><a class="back" href="index.html#stories">← All stories</a><article>{hero}<div class="article-heading"><small>{a['topic']} · {a['minutes']} min read</small><h1>{escape(a['title'])}</h1><p>{escape(a['byline'])}</p></div><div class="article-body">{a['body']}</div></article><section class="related"><h2>More from the journal</h2><div class="stories-grid">{''.join(map(card,related))}</div></section></div>'''
        (BLOG/(a['slug']+'.html')).write_text(page(a['title'],a['excerpt'],main))
    for slug in set(routes.values())-published:
        (BLOG/(slug+'.html')).unlink(missing_ok=True)


if __name__ == '__main__':
    root = fetch_doc(PARENT)
    assert root['name']=='Blog' and root['accessType']=='public' and len(root['children'])==root['childCount']
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        render(list(pool.map(fetch_doc,[c['_id'] for c in root['children']])))
