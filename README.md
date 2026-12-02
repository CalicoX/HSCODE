# HS Code Lookup

A static prototype of an HS Code (Harmonized System) lookup page, built on the
17TRACK design system. Search by product description or six-digit code and read
the classification, the drill-down path, and the destination tariff lines.

This is a front-end demo. The tariff rows are illustrative, not valid for a
customs filing.

## Run it

Any static file server works. From the project root:

```bash
python3 -m http.server 4180
```

Then open <http://localhost:4180/>.

Opening `index.html` directly from the file system also works, but a server is
recommended so the fonts and SVG assets load with correct MIME types.

## Layout

```
index.html            HS lookup: notice bar, header, hero, results, chapters, FAQ, footer
hts.html              HTS lookup: the same page for ten-digit U.S. import lines
tools.html            Cross-border Tools directory: every lookup in one list
assets/site.css       17TRACK design system: tokens, header, nav, footer, buttons
assets/hs.css         Page layer: lookup card, candidate cards, tables, chapter wizard, ad slot
assets/tools.css      Directory page layer: hero band, tool card grid
assets/app.js         Search, refine chips, destination tabs, chapter drill-down, clipboard
assets/hs-data.js     Demo dataset: chapters, headings, subheadings, US tariff rows
assets/globe.js       Animated dot-sphere in the hero
assets/ads/           Responsive ad banner (320×50 → 970×90)
assets/fonts/         Inter (latin subset)
assets/footer/        Footer logo, app badges, social icons
assets/nav/           Nav preview artwork
```

## What it does

- **Search** by description ("cotton T-shirt") or code ("610910"), then refine
  the candidate list with the filter chips.
- **Movement and destination chips** sit above the search field: Import or
  Export, and United States as the destination. The choice carries through to
  the result table.
- **Heading dropdowns** in the results list open a six-digit subheading menu,
  the same way the chapter panel does.
- **Chapter drill-down** opens a panel that walks chapter → four-digit heading →
  six-digit subheading, ending in a copyable answer card.
- **FAQ** is a native `<details>` accordion; one panel is open at a time.
- **Cross-border Tools** (`tools.html`) opens on the same dark hero as the
  lookup pages, with the animated dot globe beside the copy. Below it, every
  lookup sits in a card grid that reflows from three columns to one; adding a
  tool is a matter of dropping another `<a class="tl-card">` into the grid.
  The `Resources` menu in the header links to it.

## Responsive behavior

Content is capped at 1440px with 24px side padding. The ad banner reflows by
container query: 320×50, 468×60, 728×90, then 970×90 on wide screens. The nav
collapses to a menu button below 1024px.

The hero is a two-column grid: copy and lookup card on the left, a 300×600
rail ad on the right. Below 1024px the rail ad is hidden and the banner slot
keeps the full width. Below 768px the banner moves above the page title, so it
sits directly under the header, and the lookup card switches to the ZIP Code
page's phone layout: a compact field with the Find code button stacked full
width underneath instead of sitting inside the field.

## Data

Chapter 01 carries the full six-digit dataset. Other chapters hold a small
sample so the drill-down works end to end. Chapter 99 is reserved for
country-specific provisions.

Rates change. Confirm against the published schedule before filing anything.
