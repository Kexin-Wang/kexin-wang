# Maintaining the website

A static site: plain HTML, CSS and JavaScript, published at https://kexin-wang.github.io/kexin-wang/.

## Publishing

Every push to `main` is deployed to GitHub Pages by `.github/workflows/static.yml`; the site updates a minute or two later.
All links inside the site are relative, so it also works when you open `index.html` from your computer.

## Pages

| File | Page |
| --- | --- |
| `index.html` | Home: portrait, about, research cards, recent updates, selected publications |
| `biography.html` | Biography, positions, education, community and service |
| `research.html` | Research areas and the Z-spectrum explainer |
| `publications.html` | All publications, each with a figure |
| `presentations.html` | Invited talks, oral presentations, posters |
| `honors.html` | Fellowships, funding and awards |

## Edit the content

The text lives in `content/`:

| File | What it holds |
| --- | --- |
| `profile.json` | Name, role, links, email, about, biography, education, research areas |
| `publications.json` | Papers |
| `updates.json` | "Recent updates" on the home page |
| `presentations.json` | Talks and posters |
| `honors.json` | Funding and awards |

After editing, regenerate the pages and commit the result:

```
python3 build.py
```

`build.py` needs only Python 3 (no packages). You can also edit the `.html` files by hand, but
`build.py` rewrites them the next time it runs, so pick one way of working.

## Add or change a paper's figure

1. Save the figure as `assets/img/papers/NAME.jpg` (or `.png`).
2. In `content/publications.json`, set `"image": "NAME"` for that paper and describe the figure in `"alt"`.
3. Optional: add `assets/img/papers/NAME-thumb.jpg` (640×480) if you want a different crop for the small picture.
4. Run `python3 build.py`.

Papers with an empty `"image"` show a plain tile with the journal name instead.

## Change the portrait

Replace `assets/img/profile.jpg` with a square image (1000×1000 works well).

## The GitHub profile page

Because this repository has the same name as the account, `README.md` is shown on the profile page at
https://github.com/Kexin-Wang. Keep it a short introduction; site instructions belong in this file.
