# Replicam website: rules for working on the site

These are the rules to follow whenever the site is changed. They record the decisions made while building it.

## 1. How the site is built and published

- The site is plain HTML, CSS and JavaScript. There is no build step and no outside scripts, trackers, fonts or frameworks. Keep it that way.
- It is published by GitHub Pages from the `main` branch of `Replicam-bio/replicam-bio.github.io`, at https://replicam-bio.github.io/. A push to `main` goes live within a minute or two.
- Pages: `index.html` (Home), `products.html`, `technology.html`, `research.html` (Research), `news.html` (News), `team.html`. `about.html` and `contact.html` only redirect to the Team page; `articles.html` and `blog.html` (the old names of Research and News) redirect to their new names. `404.html` is the "page not found" page.
- The menu order is fixed: Home, Products, Technology, Research, News, Team, then the pink "Contact" button. The same links are in the footer. If a page is added, add it to the menu and footer on every page, to `ORDER` in `assets/js/site.js`, and to `sitemap.xml`.
- The pink "Contact" button is a `mailto:info@replicam.bio` link. There is no contact form.

## 2. Before every push

1. **Bump the version tag.** Every page loads `site.css`, `site.js` and `hero-organoid.js` with `?v=…` at the end. If any of those three files changed, change the tag on all pages (and in `404.html`) to a new value, for example the date plus a letter. Without this, browsers can show old code for up to 10 minutes.
2. **Test in two browsers.** Check Chrome and Safari at desktop, tablet (about 820 px) and phone (about 390 px) widths. There must be no sideways scrolling and no console errors.
3. **Test a page switch** in both browsers, including Team to Research and anything to Products. Nothing may flicker or jump.
4. **Retake the switcher snapshots** if the top of a page changed (see section 6).
5. Commit with a short message that says what changed for a visitor.

## 3. Before the public launch

The site currently tells search engines not to list it, because placeholders are still showing. At launch:

1. Replace every placeholder block (marked with the `ph` classes and a "Placeholder" tag) and the disabled "Whitepaper · coming soon" button.
2. Remove the line `<meta name="robots" content="noindex">` from the six pages. Keep it in `404.html`, `about.html` and `contact.html`.
3. If the site moves to its own domain, replace `https://replicam-bio.github.io/` with the new address in: the `og:url` and `og:image` tags on every page, `sitemap.xml` and `robots.txt`.
4. Only one Replicam site should be public. Retire or redirect the old one.

## 4. Text and content

- Do not publish funding sources or downloadable PDFs until this is decided otherwise.
- Team order on the Team page: Lakatos, Sheng, Flautner, Clark first, then the others by last name.
- Videos are placeholders until they are on YouTube. Embed from YouTube only when a real video exists.
- Placeholders stay visible on purpose so missing content is obvious. Never hide one; replace it.
- Each page needs its own `<title>`, description, and matching `og:title` and `og:description`.

## 5. News (LinkedIn posts)

Posts are copied from Replicam's LinkedIn page into `news.html` (the News page) by hand. For each new post:

- Add it at the top of the list. Only Replicam's own posts go in; reposts are left out.
- The first sentence becomes the title. The rest becomes the body. Leave out hashtags.
- Links: never show a web address. Show `[Link]` and make it open the real destination. Replace LinkedIn short links (`lnkd.in`) with the address they lead to.
- Do not add a "View on LinkedIn" link.
- Pictures: save to `assets/img/blog/<post id>-1.jpg`. Use only pictures that are part of the post, not LinkedIn's automatic preview of a linked article. A post with no picture is text only; never add a filler picture.
- Each picture must fill its area with no dark edges. Set its framing (`--l`, `--t`, `--w`, `--h` on the image) so that as little text as possible is cut off.
- Keep 12 posts visible. Mark older ones `hidden`; "Show more posts" reveals them 12 at a time.
- Layout: posts are listed one below the other, picture in a left column a third of the width, text on the right. All rows are the same height. Hovering gives a salmon border and a grey shadow.

## 6. Page switcher

- There is one switcher: a fissure in the shape of the Replicam mark opens, a see-through mark pulses once in salmon or CryoGlow blue (chosen at random, never the same colour three times running), then the page splits along the mark's diagonal and the two sides fly off. The next page waits behind at 92% and grows into place. (The tiles and folder-stack switchers were removed on 1 December 2026; they are in git history.)
- Pages are changed in place, not loaded: the next page's HTML is fetched (on hover, ahead of the click), its content replaces the current page's behind the animation, and the address, title, link-preview tags and history are updated. Safari then shows no loading bar and keeps its toolbar colour. Back and Forward return to where you were on each page. Anything unexpected (an error, a missing page, a slow network) falls back to an ordinary page load.
- So: page-level code in `site.js` goes in a function called from `bootPage()`, and anything it attaches to `window` or `document` (listeners, observers) is registered with `ReplicamPage.on(...)` / `ReplicamPage.keep(...)`, so it is taken down before the next page goes in. Inline scripts inside a page's `<body>` are run again on arrival, so they must only touch that page's own elements. The hero animation is started and stopped through `window.ReplicamHero`.
- The pieces that fly away must be removed before the next page goes in. Safari flickers otherwise, and the new page's scripts would find the old copies.
- Never redraw a whole page copy on every frame of an animation. Chrome skips frames and the next page flickers through.
- Anything that should disappear with the page during a switch must not use `visibility: visible`. Use opacity instead.
- A page must never be left stuck if the switcher fails. Keep the safety nets in `site.js` and in the small script in each page's head.
- Pressing the link of the page you are already on: at the top or the bottom of the page the mark just pulses once and nothing else changes; anywhere else the page scrolls to its top.
- Visitors who ask for reduced motion get a plain cross-fade.
- Snapshots: `assets/img/snap-<page>-d.jpg` (1200×750) and `-m.jpg` (390×844) show the top of each page with the menu hidden; the waiting page shows one until its live preview has loaded. Retake them when a page's hero changes.

## 7. Pictures and speed

- The organoid hero pictures are WebP in two sizes: full size for desktop and a 960 px wide `-960` version for screens up to 600 px. If a hero picture is replaced, make both sizes, and keep the `data-aspect` value on the page equal to the picture's width divided by its height.
- The original `.jpg` hero files stay in the repo. They are the source for the WebP files.
- The Technology panel pictures appear at their final size with no zoom or other movement, and are fetched shortly after the page opens so they are complete when scrolled to.
- Give every picture a `width` and `height`. Add `loading="lazy"` to pictures below the first screen. Hero pictures load first (`fetchpriority="high"`).
- Photos, renders and diagrams on the pages are WebP (quality about 74 for photos, 80 for diagrams). Add new ones as WebP. The originals of converted pictures are kept outside the repo in `redesign/_unused/img-originals/`.
- Keep new pictures under about 200 KB where possible.
- Every picture needs `alt` text, or `alt=""` if it is decoration.

## 8. Look and feel

- Colours: Event Horizon `#1F1F1F` (dark ground), Quark Blush `#FD92A3` (salmon; highlights only), CryoGlow `#8EEEFF` (light blue). Font: Manrope, served from the site itself.
- The Replicam logo sits in the same top-left position on every page.
- The small salmon square in the menu marks the current page.
- Desktop (wider than 1100 px): the menu bar is pinned at the top and shrinks to a compact bar after the hero: frosted glass at 50% with see-through buttons, and a shadow drawn only around it (an outer `box-shadow`, never `filter: drop-shadow`, which would show through the glass).
- Phones and tablets (up to 1100 px): the opposite. At the top the full bar is part of the page and scrolls away with it. As soon as it starts to scroll away (while still partly visible), the compact bar materialises at the bottom of the screen (within reach of a thumb, clear of the iPhone home indicator) and always stays visible; its menu opens upward. It returns into the page when you are back at the very top.
- When the footer comes into view, the full bar takes the place of the footer's logo, page links and Contact button (the copyright line stays). The slot is added by `site.js`, and the docked bar replaces the footer's own logo, page links and Contact button for visitors with scripts. Those footer links stay in the HTML for visitors without scripts.
- Moving between places uses a transporter effect: the bar shimmers away and materialises at the other end, where the sparkles linger for half a second after it has arrived, in CryoGlow or Quark Blush at random. On phones, between the bottom of the screen and the footer (which are next to each other) it moves down and grows instead. Reduced motion: a quick fade. (Flying across the page was removed on 1 December 2026.)

## 9. Security and privacy

- Never commit passwords, keys or tokens. The repo is public.
- No third-party scripts, cookies, analytics or embedded forms without an explicit decision.
- Scripts must only handle the site's own content. Never write text from the address bar or any outside source into the page.
- The arrow after a link to another site is `<span class="arr" aria-hidden="true"></span>`, never the ↗ character (iPhones draw it as an emoji).
- Links to other sites open in the same tab and carry `rel="noopener"`.
- HTTPS only. Every address in the site must start with `https://` or be relative.

## 10. Housekeeping

- `404.html` can be shown at any address, so every path in it must start with `/`.
- `assets/js/*.data.js` files are only for opening the pages straight from a folder. They are not published and must stay out of git.
- Unused files go to `redesign/_unused/` outside the repo rather than being deleted without asking.
