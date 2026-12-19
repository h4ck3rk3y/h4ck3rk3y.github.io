# gyani.net

Plain HTML and one stylesheet, served by GitHub Pages with no build step
(`.nojekyll` turns Jekyll off).

- `index.html` is the home page. `about/` is the longer version of it.
- `style.css` styles every page.
- `archive/` lists the posts from 2016 to 2026. Each one is a frozen page at
  `blog/<slug>/index.html`.
- To write something new, copy any `blog/<slug>/index.html` to a new folder,
  edit it, and link it from the Writing section of `index.html`.

The Jekyll source the old posts were generated from is in git history, at the
`last-jekyll` tag.
