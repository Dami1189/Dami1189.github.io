# Hub restructure (local branch `hub`, not pushed)

## Redirect map (old URL -> new)
- /task-force/ -> /ghpc/task-force/
- /combat-overhaul/ -> /ghpc/combat-overhaul/
- /phase-line/ -> /ghpc/phase-line/
Old pages are tiny stubs: meta refresh + rel=canonical + JS location.replace (keeps query/hash) + visible link, noindex.
Old root index.html (GHPC page) now lives at /ghpc/. Old /img/* moved to /ghpc/img/* (no redirect possible for static images; old direct image URLs / cached og:image links will 404).

## Moved
- index.html -> ghpc/index.html
- task-force/, combat-overhaul/, phase-line/ (real pages) -> ghpc/<name>/index.html
- img/* -> ghpc/img/*
Edits in those pages: /style.css, /img/, and cross-links made relative; canonical/og:url/og:image/JSON-LD point to /ghpc/...; nav gets a "Dami1189 home" link.

## New
- index.html: hub homepage (reuses style.css tokens; new .hub-head/.tile rules appended to style.css)
- account-switcher/{index,privacy,changelog}.html, assets/{ls.css,ls.js,config.js}, img/ (icon, favicon, 8 platform svgs), media/ (demo.mp4, poster, 6 gallery PNGs, thumbnail) from /home/user/rsc-account-switcher. Reuses ../multibutton/assets/site.css and site.js (EN/PL toggle, shared mb-lang key). Polish translations written by me, need native review.
- Owner placeholders: account-switcher/assets/config.js (dashed outline when value contains "[").

## Changed
- support/index.html: accepts product=account-switcher (alias of loginswitcher), nav links to Account Switcher and GHPC, product page link on the Account Switcher card.
- sitemap.xml: hub, multibutton, account-switcher (+privacy, changelog), ghpc, 3 mods at new URLs, support. Old mod URLs removed.
- Untouched: multibutton/*, robots.txt, googledee7c5216266f3a9.html, .nojekyll.

## git diff --stat (vs previous commit, renames detected)
```
 combat-overhaul/index.html                  | 167 ++-----------------------
 ghpc/combat-overhaul/index.html             | 170 ++++++++++++++++++++++++++
 {img => ghpc/img}/co_armorlab.jpg           | Bin
 {img => ghpc/img}/co_damage.jpg             | Bin
 {img => ghpc/img}/co_hitcam.jpg             | Bin
 {img => ghpc/img}/co_hud.jpg                | Bin
 {img => ghpc/img}/co_looks.gif              | Bin
 {img => ghpc/img}/co_over.jpg               | Bin
 {img => ghpc/img}/pl_hero.jpg               | Bin
 {img => ghpc/img}/pl_map.jpg                | Bin
 {img => ghpc/img}/pl_orders.jpg             | Bin
 {img => ghpc/img}/pl_report.jpg             | Bin
 {img => ghpc/img}/pl_trigger.jpg            | Bin
 {img => ghpc/img}/pl_zeus.gif               | Bin
 {img => ghpc/img}/tf_hero.jpg               | Bin
 {img => ghpc/img}/tf_lobby.jpg              | Bin
 {img => ghpc/img}/tf_mismatch.jpg           | Bin
 {img => ghpc/img}/tf_table.jpg              | Bin
 ghpc/index.html                             |  94 +++++++++++++++
 ghpc/phase-line/index.html                  | 181 ++++++++++++++++++++++++++++
 ghpc/task-force/index.html                  | 160 ++++++++++++++++++++++++
 index.html                                  | 101 +++++++---------
 account-switcher/assets/config.js             |  22 ++++
 account-switcher/assets/ls.css                |  43 +++++++
 account-switcher/assets/ls.js                 |  41 +++++++
 account-switcher/changelog.html               |  10 ++
 account-switcher/img/favicon.svg              |   1 +
 account-switcher/img/icon-512.png             | Bin 0 -> 93213 bytes
 account-switcher/img/platforms/battlenet.svg  |   1 +
 account-switcher/img/platforms/claude.svg     |   1 +
 account-switcher/img/platforms/discord.svg    |   1 +
 account-switcher/img/platforms/ea.svg         |   1 +
 account-switcher/img/platforms/epic.svg       |   1 +
 account-switcher/img/platforms/riot.svg       |   1 +
 account-switcher/img/platforms/steam.svg      |   1 +
 account-switcher/img/platforms/ubisoft.svg    |   1 +
 account-switcher/index.html                   |  33 +++++
 account-switcher/media/demo-poster.png        | Bin 0 -> 343378 bytes
 account-switcher/media/demo.mp4               | Bin 0 -> 164452 bytes
 account-switcher/media/gallery-1-switch.png   | Bin 0 -> 434923 bytes
 account-switcher/media/gallery-2-accounts.png | Bin 0 -> 427529 bytes
 account-switcher/media/gallery-3-dials.png    | Bin 0 -> 362646 bytes
 account-switcher/media/gallery-4-tray.png     | Bin 0 -> 292263 bytes
 account-switcher/media/gallery-5-trust.png    | Bin 0 -> 311890 bytes
 account-switcher/media/gallery-6-already.png  | Bin 0 -> 420377 bytes
 account-switcher/media/thumbnail.png          | Bin 0 -> 420765 bytes
 account-switcher/privacy.html                 |   9 ++
 phase-line/index.html                       | 178 ++-------------------------
 sitemap.xml                                 |  13 +-
 style.css                                   |  19 +++
 support/index.html                          |   8 +-
 task-force/index.html                       | 157 ++----------------------
 52 files changed, 866 insertions(+), 549 deletions(-)
```
