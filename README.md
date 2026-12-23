# Randall Preston — Engineering Portfolio

Static site (HTML + CSS + a little JavaScript). No build step, no frameworks. It is hosted free on GitHub Pages.

```
index.html              Home: latest-update strip, navy hero and project index, then about, skills, resume, contact
about.html              More About Me: social-style feed of photos and posts (linked from the About section)
projects/
  vu17.html             VU17 Design & Manufacturing (aero + drivetrain)
  vu18.html             VU18 Drivetrain Design
  beetlebot.html        BeetleBot (ME 2505 combat robot design, with CAD renders)
  me3-lab.html          ME³ Lab research, with the interactive 3D dual cell
  vu18-updates.html     Update feeds for the ongoing projects, opened by the "Project Updates"
  beetlebot-updates.html  button on each overview page. Posts use the same templates as
  me3-lab-updates.html  about.html (single photo, multi-photo carousel, text).
  vu18-gallery.html     VU18 Design Gallery: every iteration of each diff mount and side study,
                        with filters, search and a lightbox ("Design Gallery" button on vu18.html).
                        Its own styles and script are assets/css/gallery.css and assets/js/gallery.js;
                        its pictures are in assets/img/gallery/. The HTML and pictures are generated
                        by CHAD's gallery script, so change entries there (a hand edit to the HTML is
                        lost at the next rebuild); gallery.css and gallery.js are hand-written.
404.html                "Page not found" page
assets/
  css/styles.css        All styling. Colors, fonts and spacing are tokens at the top.
  js/main.js            Menu, dropdown, scroll effects, photo lightbox, carousels
  js/cell3d.js          The 3D dual cell on me3-lab.html (with css/cell3d.css, models/ds-cell.glb
                        and js/vendor/three-cell.min.js)
  img/                  Web-optimized photos + blueprint SVG placeholders
  Randall-Preston-Resume.pdf
tools/optimize-images.ps1   Resizes new photos for the site
Media/                  Your original photos (not uploaded; see .gitignore)
```

## Preview on your computer

From this folder, run:

```
python -m http.server 8080
```

Then open http://localhost:8080. You can also double-click `index.html`, but a few things, like the 404 page, only behave correctly through a server.

## Publishing

The site is live at https://randallpreston.github.io. GitHub Pages publishes the `main` branch, so anything
pushed or merged to `main` is live about a minute later.

The `og:image` line in each HTML file's `<head>` points to `https://randallpreston.github.io/assets/img/og-image.jpg`
(LinkedIn needs a full URL to show the preview image). If you switch to a custom domain, update that URL on every page,
along with each page's `<link rel="canonical">` and `og:url` lines, which hold that page's own full address.

## Common edits

- **Text:** edit the HTML directly. The header and footer are repeated on every page, so update all ten pages (index, about, the four project pages, the three updates pages and the VU18 gallery) when you change a nav link.
  The VU18 gallery's copy must also change in CHAD's gallery script, or the next rebuild brings the old header and footer back.
- **Latest-update strip (home page only):** the blue bar above the header in `index.html` names the newest post on an
  updates page. When a new post goes up, change its date, its text and its link to that updates page.
- **Home page project index:** each project is a `.pi-row` in the navy Projects section. Beside the list on desktop
  are two picture frames (`.pi-frame`), each holding one picture per row in the same order; hovering or focusing a row
  swaps both pictures and their captions (`data-cap`). Under 1024 px each row shows its own `.pi-media` picture
  instead. Add a row and a picture in each frame together. Renders (class `fit`) blend into the panel's navy gradient,
  so a render needs a background darker than `#0b3263`.
- **Page transitions:** moving between pages cross-fades in browsers that support cross-document view transitions
  (Chrome and Edge 126+, Safari 18.2+, Firefox 162+), and the header holds still. On the home page each project's
  name and picture carry `vt-<project>-name` and `vt-<project>-media` classes, and the same classes sit on the name
  in that project page's title (a `<span class="vt-name …">`) and on its hero `.media-frame`, so they glide between
  the two pages. For a new project, add a matching pair of classes and rules (see "Page transitions" in
  `styles.css`). Each name may appear only once on a page, or the browser skips the transition. People who turn on
  reduced motion in their system settings get plain page loads.
- **Footer title block:** the footer is laid out like a drawing's title block. Each page's Sheet cell gives its name and
  number (Home 1, VU17 2, VU18 3, VU18 Design Gallery 4, VU18 updates 5, BeetleBot 6, BeetleBot updates 7, ME³ Lab 8,
  ME³ Lab updates 9, More About Me 10, "of 10"). Bump the Revision date on all ten pages when you publish a set of changes,
  and renumber the sheets if a page is added.
- **Colors / fonts:** the `:root` block at the top of `assets/css/styles.css`. The palette is Villanova navy
  (`#00205b`) and Villanova blue (`#13b5ea`) on a light aluminum gray; the typefaces are Big Shoulders (headings)
  and Libre Franklin (text), loaded from Google Fonts in each page's `<head>`. `404.html` has its own copy of these
  styles because it can't rely on relative paths.
- **After changing the CSS or JavaScript:** bump the `?v=` date on the `styles.css` and `main.js` links in all ten
  pages (for example `styles.css?v=20261023` to `?v=20261105`). Browsers and GitHub Pages cache those files for a
  while, and a new `?v=` makes them fetch the new version right away.
- **Resume:** replace `assets/Randall-Preston-Resume.pdf` with a file of the same name, then bump the `?v=` date on
  every link to it (all ten pages). Browsers cache the PDF, so without a new `?v=` they keep showing the old resume.
- **Header monogram:** the RP sprocket is an inline `<svg class="brand-mark">` in the header of all ten pages (letters
  are Big Shoulders outlines, colors come from the `.brand-mark` rules in `styles.css`). `assets/img/favicon.svg` is
  the same drawing with fixed colors. Change all ten pages and the favicon together.
- **3D dual cell (`me3-lab.html`):** part names and descriptions are plain HTML in the `.cell3d-parts` list; the script
  shows them on hover, tap and keyboard selection. `cell3d.js` holds which model pieces belong to each entry, their
  colors and how far they move in "Take apart". The model loads only when a visitor scrolls near it, and
  `me3-dual-cell-3d.jpg` plus the written list show if it can't load. After changing `cell3d.css`, `cell3d.js` or the
  `.glb`, bump its `?v=` in `me3-lab.html`. `three-cell.min.js` is three.js r188 (MIT) cut down with esbuild to the
  parts `cell3d.js` uses.
- **New photos:** drop the original in `Media/`, then run
  ```
  powershell -ExecutionPolicy Bypass -File tools\optimize-images.ps1 -Source Media\my-photo.jpg -Name vu18-diff-mount
  ```
  This creates `assets/img/vu18-diff-mount-640.jpg` and `-1280.jpg`, with location metadata stripped (if the original is
  narrower than 1280 px, the second file is named with its real width; the script prints the names). Copy an existing
  `<figure data-zoom>` block from `projects/vu17.html` and point it at the new files. Set `--ar` to width ÷ height
  so gallery rows line up.
- **Replace a blueprint placeholder** (ME³; VU18 and BeetleBot now use CAD renders, and their old `vu18-blueprint.svg` and `beetlebot-blueprint.svg` are kept unused): swap the `.svg` `src` for your photo or CAD render,
  on both the home-page card and the project page.
