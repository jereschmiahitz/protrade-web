# protrade-web

The ProTrade marketing website, **protrade.work**. (This repository used to be called proapps-web.)
The ProApps company site, proapps.work, lives in its own repository, `proapps-web` (a different repository that reused this old name), on its own Cloudflare account.

| Folder | Website | What it is |
|---|---|---|
| `sites/protrade/` | protrade.work | ProTrade's marketing site: features, pricing, tutorials, support |
| `sites/tenantpro/` | (no domain yet) | TenantPro's website, **draft**: not on Cloudflare yet, goes live when the app launches |
| `shared/` | — | Styles, fonts and the logo (served at `/shared/`) |

The ProTrade app itself lives in a separate repository and runs at app.protrade.work.
This site only links to it (Log in, Sign up).

## Trying a site on your computer

```
sh scripts/build.sh protrade
python3 -m http.server -d dist/protrade 8080   # then open http://localhost:8080
```

The build copies `sites/<name>/` and `shared/` (served at `/shared/`) into `dist/<name>/`. No npm, no frameworks:
plain HTML, CSS and a little JavaScript.

## Deploying (Cloudflare Pages, like the app)

Step by step for protrade.work, incl. moving the domain's DNS to Cloudflare: [docs/hosting-protrade-site.md](docs/hosting-protrade-site.md).

Pages project connected to this repository (linked when this repository was still called proapps-web):

| Setting | protrade.work |
|---|---|
| Pages project | `protrade-site` |
| Production branch | `main` |
| Build command | `sh scripts/build.sh protrade` |
| Build output directory | `dist/protrade` |
| Root directory | (leave empty: the repository root) |
| Build watch paths | `sites/protrade/*`, `shared/*`, `scripts/*` |

`sites/<name>/_headers` sets the security headers (only the site's own files may load) and caching.

## ProTrade pages

`index.html` (home), `features.html` (`/features`), `pricing.html` (`/pricing`), `guides/index.html` (`/guides/`) and one
file per guide in `guides/` (`/guides/run-a-storm`…), `404.html`. Cloudflare Pages serves
`features.html` at `/features`. The menu and footer are copied into each page: change them in every page.
Prices and plan contents come from the app (its CLAUDE.md and `PLANS`); update every page when they change.

## Where the ProTrade pictures come from

`sites/protrade/img/` holds screenshots of the app's demo (`app.protrade.work/#demo`):
- phone screens (390px wide phone, saved 600px wide WebP): estimate and snow are the app's own Welcome pictures
  (`public/welcome/` in the app repository); routes, portal and assistant were taken the same way.
- computer screens `desk-*.webp` (1440 x 900 window, saved 1440 wide): home, money (Finances), calendar, team, leads,
  routes, analytics, inventory. The route map is hidden in the routes pictures (it needs MapTiler, which only
  answers the app's own address).
- messages (phone) shows the chat list.
- `img/guides/<guide>-<step>.webp`: one phone screenshot per guide step, taken by walking through the step in the demo.
Take new ones whenever those app screens change.

## TenantPro site (draft)

`sites/tenantpro/` uses the protrade.work look with TenantPro's orange (#FF6D00) where ProTrade uses black and green.
The app's name and addresses live in **one place**, `sites/tenantpro/site.conf`:

```
NAME=TenantPro      # rename the app here (e.g. ProUnits) and rebuild
DOMAIN=…            # the site's address once the domain is bought
APP_URL=…           # where Get started / Log in go (an email to ProApps until the app has an address)
```

`scripts/build.sh` swaps every `{{NAME}}`, `{{DOMAIN}}` and `{{APP_URL}}` in the pages for those values (only for sites
that have a `site.conf`; protrade.work has none). Write `{{NAME}}` in new pages instead of the name.
Pages: `index.html`, `features.html` (`/features`), `tenants.html` (`/tenants`), `pricing.html` (`/pricing`), `404.html`; the menu and
footer are copied into each. **Pricing is placeholders** (`PLAN1_NAME`…`PLAN3_UNITS`, `PRICING_NOTE`, `FAQ_*` in `site.conf`).
The app has no screenshots yet: `img/desk-home.webp` and `img/portal.webp` are drawn stand-ins (sample landlord "Lakeview
Rentals"), and `.mock` cards are drawn in HTML. Swap in real app screenshots before launch.
Try it: `sh scripts/build.sh tenantpro && python3 -m http.server -d dist/tenantpro 8080`.
When it goes live: a new Cloudflare Pages project, build `sh scripts/build.sh tenantpro`, output `dist/tenantpro`,
watch paths `sites/tenantpro/*`, `shared/*`, `scripts/*`.
