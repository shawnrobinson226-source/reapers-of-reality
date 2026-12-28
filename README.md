# Reapers of Reality

Static HTML, CSS, and JavaScript website. No dependency installation, framework, or build step.

## Pages

The 11 main pages are `index.html`, `start-here.html`, `reality-check.html`, `library.html`,
`framework.html`, `tools.html`, `practices.html`, `inner-gap.html`, `field-notes.html`,
`ecosystem.html`, and `contact.html`.

Three compatibility redirects remain: `book.html` → `library.html#way-of-the-reaper`,
`code.html` → `framework.html#the-code`, and `the-way.html` → `framework.html`.
Shared presentation and navigation are in `styles.css` and `script.js`.

## Books, artwork, and worksheets

The Library contains six books and 17 edition purchase links. Book covers, seven tool images,
and brand assets are under `assets/`. The beginner worksheet is available in HTML, Markdown,
and fillable PDF under `assets/downloads/`, with its local font and license.

## Local review

Serve this folder with an existing static HTTP server and open `index.html` through its local URL.
For example, with Python already available: `python -m http.server 3217 --bind 127.0.0.1`.
Test keyboard navigation and both mobile and desktop layouts. No install or build is needed.

## Reality Check and privacy

Reality Check offers the same optional reflection prompts for every entry. It does not classify
text, diagnose a pattern, save writing, or send entries. Values live in page controls; Reset clears
them. Browser recovery, extensions, and shared-device access remain relevant. Google Fonts and
ordinary hosting requests are external connections. These prompts provide educational reflection,
not professional advice or guaranteed outcomes.

Stand Within is a separate app at `https://standwithin.reaperofreality.com/`. Direct links use
`referrerpolicy="no-referrer"` and `rel="noreferrer"`, without a writing payload or query string.
Its device storage and privacy behavior are separate from this site. Its code is not part of this repository.

## Source and release scope

Content uses the six mature Reapers books; the Framework distinguishes the compact five-position
Loop and Method from the broader architecture of evidence, review, correction, continuity, and capacity.
Historical extractions and private notes do not independently establish current doctrine.

This release candidate is based on main commit `ac6695f641ab769d840edee90cc4f410ea361a79`.
`CNAME` names the public domain. This folder is a review candidate; local changes do not constitute
a production release. Publishing requires the author's separate approval.

## Optional identity motion

The homepage first displays the approved static artwork. Responsive WebP derivatives keep the
source aspect and transparency; the original PNGs remain as fallbacks. Full-size WebP copies
decode to identical RGBA pixels. Smaller variants use Lanczos resampling from those originals.

`motion-entry.js` loads `interactive-marks.js` only after Play motion. The three optional mesh
containers under `assets/brand/motion/` total 3,225,325 bytes. They losslessly preserve the
reviewed private mesh attributes, indices and textures. The earlier 7.9 MB bundle is not shipped.

Reduced-motion preference keeps the static view. Missing WebGL2, unsupported decompression,
network failure or context loss leaves the static artwork available. Motion pauses offscreen
and in background tabs; idle paused rendering stops. The canvas is capped at 650,000 pixels,
with DPR at most 1 on narrow/coarse-pointer layouts and frame targets of 24 fps mobile / 30 fps
desktop. These are implementation budgets, not a guarantee of physical-device performance.

Arrow keys tilt the stage; Home or Escape faces front. There is no audio, tracking, persistence,
external motion asset or journal transfer. Geometry loading is independent of Reality Check.
