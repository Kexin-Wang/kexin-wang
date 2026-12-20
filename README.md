# Kexin Wang — personal website

A static site: plain HTML, CSS and JavaScript. Nothing needs to be installed or built to publish it.

## Launch on GitHub Pages

1. Create a **public** repository on GitHub.
   - Name it `YOUR-USERNAME.github.io` to get the address `https://YOUR-USERNAME.github.io`.
   - Any other name gives `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.
2. Upload everything in this folder to the repository's `main` branch, keeping the folders as they are
   (`assets/`, `content/`, the `.html` files). The empty `.nojekyll` file is optional.
3. In the repository, open **Settings → Pages**. Under "Build and deployment", choose
   **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. The site is live at the address above a minute or two later.

All links inside the site are relative, so it works at either kind of address and also when you
open `index.html` from your computer.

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

Replace `assets/img/profile.jpg` with a square image (800×800 works well).
