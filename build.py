#!/usr/bin/env python3
"""Builds the site's HTML pages from the files in content/.

Usage:  python3 build.py
Needs only the Python standard library. Edit the JSON files in content/, run this,
and commit the regenerated .html files. Text in the JSON files may contain simple
HTML such as <em>…</em> or links; write a literal ampersand as &amp;.
"""
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))


def load(name):
    with open(os.path.join(ROOT, 'content', name), encoding='utf-8') as f:
        return json.load(f)


P = load('profile.json')
PUBS = load('publications.json')['papers']
UPDATES = load('updates.json')['updates']
TALKS = load('presentations.json')
HONORS = load('honors.json')
with open(os.path.join(ROOT, 'content', 'zspectrum.html'), encoding='utf-8') as f:
    ZFIG = f.read()

FULL_NAME = f"{P['name']}, {P['suffix']}"
NAV = [
    ('index.html', 'Home'),
    ('biography.html', 'Biography'),
    ('research.html', 'Research'),
    ('publications.html', 'Publications'),
    ('presentations.html', 'Presentations'),
    ('honors.html', 'Honors'),
]


def attr(text):
    """Plain text made safe for use inside an HTML attribute."""
    return html.escape(re.sub(r'<[^>]+>', '', text), quote=True)


def icon(name, extra=''):
    paths = {
        'scholar': '<path d="M2 9l10-5 10 5-10 5L2 9Z"/><path d="M6 11.5V16c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4.5"/><path d="M22 9v6"/>',
        'pubmed': '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14Z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
        'linkedin': '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
        'mail': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
        'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
        'moon': '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
        'menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
    }
    return (f'<svg class="icon {extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{paths[name]}</svg>')


def profile_links(compact=False):
    e = P['email']
    shown = f"{e['user']} (at) {e['domain'].replace('.', ' (dot) ')}"
    cls = 'profile-links is-compact' if compact else 'profile-links'
    return f'''<ul class="{cls}">
      <li><a href="{attr(P['links']['scholar'])}">{icon('scholar')}<span class="label">Google Scholar</span></a></li>
      <li><a href="{attr(P['links']['pubmed'])}">{icon('pubmed')}<span class="label">PubMed</span></a></li>
      <li><a href="{attr(P['links']['linkedin'])}">{icon('linkedin')}<span class="label">LinkedIn</span></a></li>
      <li class="email">{icon('mail')}<span>{shown}</span><button type="button" class="copy-email" data-user="{attr(e['user'])}" data-domain="{attr(e['domain'])}">Copy</button></li>
    </ul>'''


def page(filename, title, body, description=None, search=None, scripts=()):
    current = ' aria-current="page"'
    nav = '\n'.join(
        f'          <li><a href="{href}"{current if href == filename else ""}>{label}</a></li>'
        for href, label in NAV)
    search_meta = f'\n<meta name="claude:search" content="{attr(search)}">' if search else ''
    doc = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>{search_meta}
<meta name="description" content="{attr(description or P['description'])}">
<meta name="author" content="{attr(P['name'])}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&amp;family=STIX+Two+Text:ital,wght@0,400..700;1,400..700&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/main.css">
<script>try{{var t=localStorage.getItem('kw-theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t)}}catch(e){{}}</script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="container header-inner">
    <a class="wordmark" href="index.html">{P['name']}</a>
    <nav id="site-nav" class="site-nav" aria-label="Main">
      <ul>
{nav}
      </ul>
    </nav>
    <div class="header-actions">
      <button class="icon-button theme-toggle" type="button" aria-label="Switch between light and dark mode" title="Light / dark mode">{icon('sun', 'icon-sun')}{icon('moon', 'icon-moon')}</button>
      <button class="icon-button nav-toggle" type="button" aria-label="Menu" aria-expanded="false" aria-controls="site-nav">{icon('menu')}</button>
    </div>
  </div>
</header>
<main id="main" class="container">
{body}
</main>
<footer class="site-footer">
  <div class="container footer-inner">
    {profile_links(compact=True)}
    <p class="footer-meta">&copy; 2026 {P['name']}. Last updated {P['updated']}.</p>
  </div>
</footer>
<script src="assets/js/main.js" defer></script>{''.join(f'{chr(10)}<script src="{src}" defer></script>' for src in scripts)}
</body>
</html>
'''
    with open(os.path.join(ROOT, filename), 'w', encoding='utf-8') as f:
        f.write(doc)
    print('wrote', filename)


def rows(items):
    """Key | value rows: each item has 'when', 'what' and an optional 'detail'."""
    out = []
    for it in items:
        detail = f'<p class="detail">{it["detail"]}</p>' if it.get('detail') else ''
        out.append(f'      <li><span class="when">{it["when"]}</span><div class="what"><p>{it["what"]}</p>{detail}</div></li>')
    return '<ul class="rows">\n' + '\n'.join(out) + '\n    </ul>'


def talk_rows(items):
    return rows([{'when': t['when'], 'what': t['title'], 'detail': t['where']} for t in items])


def find_image(name):
    """Path of assets/img/papers/NAME.(jpg|jpeg|png|webp), or None if there is no such file."""
    if not name:
        return None
    for ext in ('.jpg', '.jpeg', '.png', '.webp'):
        if os.path.exists(os.path.join(ROOT, 'assets', 'img', 'papers', name + ext)):
            return f'assets/img/papers/{name}{ext}'
    return None


def pub(p):
    doi = f"https://doi.org/{p['doi']}"
    authors = re.sub(r'\[\[(.+?)\]\]', r'<strong class="me">\1</strong>', p['authors'])
    full = find_image(p.get('image'))
    if full:
        alt = attr(p.get('alt', 'Figure for this paper'))
        small = find_image(p['image'] + '-thumb') or full     # no thumbnail file: show the full figure, scaled down
        thumb = (f'<a class="pub-thumb" href="{full}" data-caption="{attr(p["title"])}" data-alt="{alt}">'
                 f'<img src="{small}" alt="{alt}" width="640" height="480" loading="lazy"></a>')
    else:
        thumb = f'<div class="pub-tile" aria-hidden="true"><em>{p["journal"]}</em><span>{p["year"]}</span></div>'
    note = f'\n        <p class="pub-note">{p["note"]}</p>' if p.get('note') else ''
    summary = f'\n        <p class="pub-summary">{p["summary"]}</p>' if p.get('summary') else ''
    more = f'<a class="btn" href="{attr(p["fulltext"])}">Full text</a>' if p.get('fulltext') else ''
    return f'''    <li class="pub">
      {thumb}
      <div class="pub-body">
        <p class="pub-title"><a href="{doi}">{p["title"]}</a></p>
        <p class="pub-authors">{authors}</p>
        <p class="pub-venue"><em>{p["journal"]}</em> {p["cite"]} ({p["year"]})</p>{note}{summary}
        <p class="pub-links"><a class="btn" href="{doi}">DOI</a>{more}</p>
      </div>
    </li>'''


# ---------------------------------------------------------------- home
cards = '\n'.join(f'''      <a class="card" href="research.html#{a['id']}">
        <div class="card-media"><img src="assets/img/research/{a['image']}" alt="{attr(a['alt'])}" width="640" height="480" loading="lazy"></div>
        <div class="card-body">
          <h3 class="card-title">{a['card_title']}</h3>
          <p class="card-text">{a['card_text']}</p>
        </div>
      </a>''' for a in P['research_areas'])
news = '\n'.join(
    f'      <li><span class="news-date">{u["date"]}</span><p class="news-text">{u["text"]} '
    f'<a class="news-link" href="{attr(u["link"])}">{u["label"]}</a></p></li>' for u in UPDATES)
selected = '\n'.join(pub(p) for p in PUBS if p.get('selected'))
home = f'''  <section class="hero" aria-labelledby="hero-name">
    <div class="hero-text">
      <h1 id="hero-name" class="hero-name">{FULL_NAME}</h1>
      <p class="hero-role">{P['role']}</p>
      <ul class="hero-affiliations">
{chr(10).join(f"        <li>{a}</li>" for a in P['affiliations'])}
      </ul>
      <ul class="chips" aria-label="Research keywords">
{chr(10).join(f"        <li>{k}</li>" for k in P['keywords'])}
      </ul>
      {profile_links()}
    </div>
    <figure class="hero-photo">
      <img src="assets/img/profile.jpg" alt="Portrait of {attr(P['name'])}" width="800" height="800">
    </figure>
  </section>

  <section class="movie" id="cest-movie" aria-labelledby="movie-title">
    <div class="movie-stage">
      <canvas class="movie-canvas" role="img" aria-label="Animation of creatine and water molecules. A radiofrequency pulse saturates protons at the chosen frequency; creatine protons swap places with water protons, carrying the saturation into the water."></canvas>
    </div>
    <div class="movie-panel">
      <h2 class="movie-title" id="movie-title">Seeing creatine through water</h2>
      <p class="movie-lead">A radiofrequency pulse saturates protons at one frequency. At 2.0 ppm it hits creatine&rsquo;s guanidino protons, which swap places with water protons and carry the saturation with them, so the water signal drops.</p>
      <div class="cm-signal"><span>Water signal, S/S&#8320;</span><span class="cm-meter-value">1.00</span></div>
      <div class="cm-meter" aria-hidden="true"><span class="cm-meter-fill"></span></div>
      <p class="cm-z-label">Z-spectrum, one point per frequency</p>
      <svg class="cm-z" viewBox="0 0 260 162" role="img" aria-label="Z-spectrum built by the animation: water signal against saturation offset, with a dip at 2 ppm from creatine and a deep dip at 0 ppm from water."></svg>
      <div class="cm-control">
        <label for="cest-offset">Saturation frequency <output class="cm-offset" for="cest-offset">+5.0 ppm</output></label>
        <input type="range" id="cest-offset" min="-5" max="5" step="0.1" value="-5">
      </div>
      <div class="cm-row"><button type="button" class="cm-play" aria-pressed="false">Pause</button><span class="cm-status">Stepping through frequencies, one point at a time</span></div>
    </div>
    <p class="movie-caption"><span class="legend-dot is-plain"></span>proton <span class="legend-dot is-sat" style="margin-left:10px"></span>saturated proton. Move the pointer across the scene to set the frequency yourself. Schematic: molecule numbers and effect sizes are exaggerated, and the dashed line is the expected curve.</p>
  </section>

  <section class="section" id="about" aria-labelledby="about-title">
    <h2 class="section-title" id="about-title">About</h2>
    <div class="prose">
{chr(10).join(f"      <p>{t}</p>" for t in P['about'])}
    </div>
  </section>

  <section class="section" id="research" aria-labelledby="research-title">
    <div class="section-head">
      <h2 class="section-title" id="research-title">Research</h2>
      <a class="more-link" href="research.html">More on my research</a>
    </div>
    <div class="cards">
{cards}
    </div>
  </section>

  <section class="section" id="updates" aria-labelledby="updates-title">
    <h2 class="section-title" id="updates-title">Recent updates</h2>
    <ul class="news">
{news}
    </ul>
  </section>

  <section class="section" id="selected-publications" aria-labelledby="selected-title">
    <div class="section-head">
      <h2 class="section-title" id="selected-title">Selected publications</h2>
      <a class="more-link" href="publications.html">Full list</a>
    </div>
    <ul class="pubs pubs--feature">
{selected}
    </ul>
    <p class="note" style="margin-top:16px">&dagger; These authors contributed equally. Select a figure to enlarge it.</p>
  </section>'''
page('index.html', FULL_NAME, home, scripts=('assets/js/cest-movie.js',),
     search=("Personal academic website of Kexin Wang, an MRI scientist at Cedars-Sinai Medical Center. "
             "The home page has her portrait, research keywords, an animated scene of creatine protons exchanging with water that builds a Z-spectrum as it steps through frequencies, an about section, four research cards with figures, "
             "recent updates and selected publications, each with a figure that enlarges. Other pages cover biography, "
             "research, all publications, presentations and honors. Also describable as a researcher homepage or online CV."))

# ---------------------------------------------------------------- biography
bio = f'''  <div class="page-head">
    <h1 class="page-title">Biography</h1>
  </div>
  <section class="section" style="padding-top:20px">
    <div class="prose">
{chr(10).join(f"      <p>{t}</p>" for t in P['biography'])}
    </div>
  </section>
  <section class="section" id="positions">
    <h2 class="section-title">Positions</h2>
    {rows(P['positions'])}
  </section>
  <section class="section" id="education">
    <h2 class="section-title">Education</h2>
    {rows(P['education'])}
  </section>
  <section class="section" id="service">
    <h2 class="section-title">Community and service</h2>
    {rows(P['service'])}
  </section>'''
page('biography.html', f"Biography | {P['name']}", bio)

# ---------------------------------------------------------------- research
by_doi = {p['doi']: p for p in PUBS}
areas = []
for a in P['research_areas']:
    refs = '\n'.join(
        f'          <li><a href="https://doi.org/{d}">{by_doi[d]["title"]}</a>, <em>{by_doi[d]["journal"]}</em> {by_doi[d]["year"]}</li>'
        for d in a['papers'])
    areas.append(f'''    <article class="area" id="{a['id']}">
      <div>
        <h2 class="area-title">{a['title']}</h2>
        <p class="area-text">{a['text']}</p>
        <ul class="area-papers">
{refs}
        </ul>
      </div>
      <figure class="area-media"><img src="assets/img/research/{a['image']}" alt="{attr(a['alt'])}" width="640" height="480" loading="lazy"></figure>
    </article>''')
research = f'''  <div class="page-head">
    <h1 class="page-title">Research</h1>
    <p class="page-lead">{P['research_intro']}</p>
  </div>
  <section class="section">
    <div class="explainer">
      <div class="prose">
        <h2 class="section-title">How CEST sees creatine</h2>
        <p>CEST MRI does not measure creatine directly. A radiofrequency pulse saturates protons at a chosen frequency, and where those protons exchange with water, the water signal drops. Sweeping the frequency gives a Z-spectrum, in which each exchanging group leaves a dip at its own offset.</p>
        <p>Creatine&rsquo;s guanidino protons sit 2.0 ppm from water. Select a signal in the figure to see what it reports.</p>
      </div>
{ZFIG}
    </div>
  </section>
  <section class="section" style="padding-top:28px">
{chr(10).join(areas)}
  </section>'''
page('research.html', f"Research | {P['name']}", research,
     description="Research of Kexin Wang: CEST MRI for creatine mapping, from exchange physics and mouse models to whole-brain imaging in people and clinical studies.")

# ---------------------------------------------------------------- publications
groups = []
for year in sorted({p['year'] for p in PUBS}, reverse=True):
    items = '\n'.join(pub(p) for p in PUBS if p['year'] == year)
    groups.append(f'    <h2 class="pub-year">{year}</h2>\n    <ul class="pubs">\n{items}\n    </ul>')
publications = f'''  <div class="page-head">
    <h1 class="page-title">Publications</h1>
    <p class="page-lead">Peer-reviewed journal articles. The complete list, with conference abstracts and preprints, is on <a href="{attr(P['links']['scholar'])}">Google Scholar</a>.</p>
  </div>
  <section>
{chr(10).join(groups)}
    <p class="note" style="margin-top:16px">&dagger; These authors contributed equally. Select a figure to enlarge it.</p>
  </section>'''
page('publications.html', f"Publications | {P['name']}", publications,
     description="Publications of Kexin Wang on CEST MRI, creatine mapping and brain metabolism, each with a representative figure.")

# ---------------------------------------------------------------- presentations
presentations = f'''  <div class="page-head">
    <h1 class="page-title">Presentations</h1>
  </div>
  <section class="section" style="padding-top:20px" id="invited">
    <h2 class="section-title">Invited talks</h2>
    {talk_rows(TALKS['invited'])}
  </section>
  <section class="section" id="oral">
    <h2 class="section-title">Oral presentations</h2>
    {talk_rows(TALKS['oral'])}
  </section>
  <section class="section" id="posters">
    <h2 class="section-title">Poster presentations</h2>
    {talk_rows(TALKS['posters'])}
  </section>
  <section class="section" id="hosted">
    <h2 class="section-title">Panels hosted</h2>
    {talk_rows(TALKS['hosted'])}
  </section>'''
page('presentations.html', f"Presentations | {P['name']}", presentations,
     description="Invited talks, oral presentations and posters by Kexin Wang.")

# ---------------------------------------------------------------- honors
award_rows = '\n'.join(
    f'      <li><span class="when">{a["when"]}</span><ul class="what">' + ''.join(f'<li>{i}</li>' for i in a['items']) + '</ul></li>'
    for a in HONORS['awards'])
honors = f'''  <div class="page-head">
    <h1 class="page-title">Honors</h1>
  </div>
  <section class="section" style="padding-top:20px" id="funding">
    <h2 class="section-title">Fellowships and funding</h2>
    {rows(HONORS['funding'])}
  </section>
  <section class="section" id="awards">
    <h2 class="section-title">Awards</h2>
    <ul class="rows">
{award_rows}
    </ul>
  </section>'''
page('honors.html', f"Honors | {P['name']}", honors,
     description="Fellowships, funding and awards of Kexin Wang.")
