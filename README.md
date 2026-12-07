# The Fools’ Diary near the Apocalypse

A publishing platform for mathematical writing: a public website plus a dashboard with a block editor,
first-class LaTeX, a media library, scheduling, SEO tools, a live theme customizer, and an admin-only
custom CSS/JS/HTML system with drafts, preview, version history and rollback.

**Stack:** Next.js 14 (App Router) · Firebase Authentication, Firestore, Storage · Firebase App Hosting ·
KaTeX (rendered on the server) · CodeMirror 6.

---

## 1. Set up (about 20 minutes)

You need Node 20+, the Firebase CLI (`npm i -g firebase-tools`) and a Firebase project on the **Blaze** plan
(App Hosting requires it; a small blog stays within the free allowances).

1. **Create the project** in the Firebase console. Add a **Web app** and copy its config.
2. **Authentication → Sign-in method:** enable *Email/Password* (and *Google* if you want it).
3. **Firestore Database:** create it in production mode. **Storage:** create the default bucket.
4. **Fill in `apphosting.yaml`** (the `NEXT_PUBLIC_FIREBASE_*` values and `NEXT_PUBLIC_SITE_URL`). Put the project
   id in `.firebaserc`.
5. **Create the two server secrets** (random, long):
   ```bash
   firebase apphosting:secrets:set fools-diary-setup-key     # gates the one-time “first admin” claim
   firebase apphosting:secrets:set fools-diary-cron-secret   # optional, for exact-time scheduled publishing
   ```
6. **Deploy the security rules and indexes:** `npm run deploy:rules`
7. **Create the App Hosting backend** (`firebase apphosting:backends:create`), connect your Git repo, and roll out.
8. **Open `/admin/login`.** On a fresh project it shows *Set up your publication*: enter your name, email, a password
   and the setup key. That account becomes the administrator, and setup closes permanently.
   Optionally set `INITIAL_ADMIN_EMAIL` to restrict who may claim it.
9. *(Optional)* In Authentication → Settings → User actions, untick **Enable create (sign-up)** once your admin exists.
   Strangers who sign up have no role and can do nothing, but this closes the door entirely. Invite people from
   **Users** (the server creates their account and gives you a password-setup link).

**Local development:** `cp .env.example .env.local`, fill it in (for server access put a service-account JSON on one line
in `FIREBASE_SERVICE_ACCOUNT`, or set `GOOGLE_APPLICATION_CREDENTIALS`), then `npm install && npm run dev`.

> **Build flags.** `next.config.mjs` sets `typescript.ignoreBuildErrors` and `eslint.ignoreDuringBuilds` to `true`
> because this code base was written and tested without being able to run `npm install` (see §8). Run
> `npm run typecheck` once; when it is clean, set both flags to `false`. `npm test` runs the logic and KaTeX tests.

---

## 2. Writing

**Block editor.** Press `/` in an empty paragraph, or the **+** buttons, to add blocks. Blocks: paragraph, heading, list,
quote, code (syntax-highlighted), table, **equation**, **theorem / lemma / definition / …**, **proof**, **diagram**,
**references**, image, embed (YouTube, Vimeo, Desmos, GeoGebra), columns, group, callout, collapsible, separator,
table of contents, sandboxed HTML, trusted HTML snippet, and *reusable* blocks. Patterns insert ready-made combinations
(theorem + proof, abstract, aligned derivation…).

| Shortcut | Action |
|---|---|
| `$x^2$` | typing the closing `$` turns it into inline maths (click it to edit) |
| `Alt+M` | insert inline maths |
| `Ctrl/⌘ + B / I / U / K` | bold, italic, underline, link |
| `Ctrl/⌘ + Z`, `Shift+Z` | undo / redo (whole document, including blocks) |
| `Ctrl/⌘ + S` | save |
| `Enter` / `Shift+Enter` | new block / line break |
| `Backspace` in an empty block | delete it and move up |

**Per-block design:** select any block → *Block* tab → spacing, colours, border, radius, font size, alignment, max width,
hide on phones/desktop, anchor ID, extra CSS classes and inline CSS declarations (sanitised: no `url()`, no `@rules`).
Any block can be saved as a **reusable block** (synced everywhere, including footer and sidebar widgets).

**Drafts, autosave, history.** Drafts autosave every few seconds (configurable). Published or scheduled posts never
autosave onto the live page: their working copy goes to a side revision and the editor offers to restore it. Every Save,
Update and Publish stores a revision (last 40 kept) you can restore from the *History* tab.

**Scheduling.** Pick a future date in *Post → Publish date* and press **Schedule**. The post goes live within about a
minute of that time (scheduled posts are promoted whenever the cached listings refresh). For exact timing, point Cloud
Scheduler at `GET /api/cron/publish` with `Authorization: Bearer <CRON_SECRET>` every minute.

**Preview.** The *Preview* toggle shows the real public template at phone/tablet/desktop widths and updates **live while
you type, before saving**. The eye button opens the same preview in a new tab.

**SEO.** Per article: SEO title, description, canonical URL, social image, keywords, noindex/nofollow, with a search-result
preview and checks. Site-wide: title template, defaults, robots.txt, verification codes. The site also generates
`/sitemap.xml`, `/feed.xml`, Open Graph/Twitter metadata and JSON-LD (`BlogPosting`, breadcrumbs).

---

## 3. Mathematics

Maths is rendered by KaTeX **on the server**: no layout shift, no JavaScript needed by readers, MathML included for
screen readers. The editor uses the same renderer, so the preview is exactly what readers see.

**Inline and display.** `$…$` for inline. *Equation* blocks are display maths with an environment menu:
display, numbered equation, `align`, `gather`, `multline` (approximated with `gather`), plus any environment you type
yourself: `aligned`, `alignedat`, `alignat`, `gathered`, `split`, `cases`/`dcases`/`rcases`, `matrix`, `pmatrix`,
`bmatrix`, `Bmatrix`, `vmatrix`, `Vmatrix`, `smallmatrix`, `array`, `subarray`, `CD`, …

**Numbering, labels, cross-references.** Equation numbers are global across the article (or restart per section: *Settings →
Mathematics*). Put `\label{eq:name}` on a numbered line, `\nonumber` or `\notag` to skip a line, `\tag{*}` for a custom tag. Then
anywhere in text (or inside maths):

| Write | Renders |
|---|---|
| `\eqref{eq:name}` | (3), a link to the equation |
| `\ref{thm:main}` | 2 |
| `\autoref{thm:main}` / `\cref{…}` | Theorem 2 (works for equations, sections, figures, tables) |
| `\cite{knuth}` | [1], from the *References* block |

Theorems, lemmas, definitions, examples, remarks … are blocks you can nest anything inside (paragraphs, equations, lists).
Give them a *label* in the block settings. Add your own environments under *Settings → Mathematics → Environments*.
Proofs end with a configurable mark (∎). Figures, tables and diagrams can be numbered and labelled the same way.

**Macros and packages.** *Mathematics* in the dashboard holds a site-wide LaTeX preamble (`\newcommand`, `\renewcommand`,
`\providecommand`, `\def`, `\DeclareMathOperator`, with line-numbered errors) and 11 switchable macro packages (number sets,
delimiters, calculus, linear algebra, probability, algebra, category theory, topology, logic, number theory, physics-lite).
Each article can add its own macros (*Math* tab). Define your own packages in the dashboard, or add built-in ones in
`lib/math/packages.ts`. A test bench renders any snippet against your current settings.

**Diagrams.** *Diagram* block: commutative diagrams via `\begin{CD}` with templates (square, exact sequence, pullback, …), or
an SVG (shown as an image, so scripts never run). TikZ and xy-pic are not supported by KaTeX; the editor says so and points
to alternatives.

**Errors.** Invalid maths never breaks a page: authors get an underlined position in the editor, the KaTeX message and a
plain-English hint; readers see the source with a one-line note.

---

## 4. Design and customisation

**Appearance** is a live customizer: the preview updates as you change anything, and nothing is public until you press
*Publish* (every publish is snapshotted in *History*, with one-click restore).

* **Themes:** 5 presets (Fool’s Almanac is the default), save your own, import/export JSON.
* **Colours:** two full palettes (light and dark) with live WCAG contrast ratios.
* **Typography:** body/heading/code fonts (Google Fonts list or any CSS stack), size, line height, heading scale and weight,
  letter and paragraph spacing.
* **Layout:** reading/wide/site widths, density, corner radius, post-list layout (list, grid, magazine, compact), card style,
  optional sidebar, maths size and spacing, theorem style.
* **Header and footer:** four header layouts, sticky/blur/transparent, logo, search, theme switch, button; footer columns of widgets
  (text, menu, recent posts, categories, tags, search, any *reusable block*), social links.
* **Menus:** nested header and footer menus.
* **Article templates:** choose and order the sections of an article (title, meta, image, abstract, contents, body, tags, related, prev/next),
  width, and contents placement (top or sticky side column). Each article can override template, header/footer visibility,
  width, colours, fonts, title and numbering.
* **Variables:** your own CSS custom properties.
* **Editor experience** (*Settings → Editor*): autosave interval, font, column width, show the site’s typography in the editor,
  hide blocks from the inserter, custom editor-only CSS.

### Custom code (administrators only)

*Custom code* manages CSS, JavaScript and HTML entries:

* **Scope:** whole site, all posts, all pages, one article, a category, a tag, or a URL path (`/posts/*`).
* **Position:** stylesheet; JS at the end of `<body>` or in `<head>`; HTML in `<head>`, start/end of `<body>`, or *inline* (used by
  *Trusted snippet* blocks).
* **Editor:** syntax highlighting, autocomplete (CSS properties and every `--fd-*` theme variable; browser globals for JS), live
  linting (JavaScript syntax via acorn, CSS syntax, accidental secrets).
* **Workflow:** *Save draft* → **Live preview** (your unsaved draft applied on top of the real page, with this entry’s published
  version switched off; console shows runtime errors) → *Publish* (validated, versioned) → on/off switch.
* **History:** every publish is a version; load any into the editor or **roll back** (publishes it as a new version).
* **In scripts:** `FoolsDiary.onPage(function (path) { … })` runs on first load and after every in-site navigation.
* **Safe mode:** add `?nocustom=1` to any URL (or `?nocustom=<entryId>`) to load the site without custom code.

**How it stays safe:** only administrators can read it; *every* write goes through a server route that verifies the Firebase
ID token and role, validates size and syntax, blocks content that looks like credentials (private keys, service-account JSON,
API secrets, server env-var names), versions it and revalidates caches. Firestore rules deny all direct browser writes.
Server secrets exist only in server environment variables and are never bundled for browsers. The Firebase web config is public by design.
Note that published JavaScript runs with full page privileges, like any script you add to a site; only publish code you trust.
Because this feature needs inline scripts, the public site ships without a strict CSP; add one at your CDN if your policy demands it.

---

## 5. Roles and security model

| Role | Can |
|---|---|
| **admin** | everything: settings, appearance, maths, custom code, users, tools |
| **editor** | all posts and pages, taxonomy, media, reusable blocks |
| **author** | create and edit their own posts, upload media, create tags |

* Roles are Firebase **custom claims**, set only by the server. Firestore and Storage rules read the claim. Users cannot change their own role.
* The public site reads Firestore with the Admin SDK on the server; **browsers never read content directly**, so the rules can deny everything
  except staff.
* Custom HTML written by anyone runs in a sandboxed iframe (no access to your origin); HTML that runs inline must be an admin-published *snippet*.
* All text content is sanitised against an allowlist at render time as well as at save time, and block-level CSS is reduced to safe declarations.
* The first-admin claim requires a server secret, works once (transactional), and can be locked to one verified email.

---

## 6. Architecture

```
app/(site)/…           public pages: home, /posts/[slug], /[slug] (pages), category, tag, search, archive (ISR, 60 s)
app/(admin)/admin/…    dashboard (client app, rules-enforced)        app/(preview)/preview   live preview route
app/api/…              setup · users · revalidate · slug · code (publish/rollback) · cron/publish
app/sitemap.ts, robots.txt/route.ts, feed.xml/route.ts
components/render/     BlockRenderer — ONE renderer used by the public site, the editor preview and widgets
components/site/       header, footer, widgets, post view, lists, custom-code injection
components/editor/     block editor: rich text engine, blocks, inserter, inspector, sidebar panels, editor screen
components/admin/      shell, auth, schema-driven forms, media library, code editor (CodeMirror), menu editor
lib/math/              KaTeX wrapper, preamble parser, macro packages, numbering/cross-reference engine
lib/data/public.ts     server data layer (Admin SDK, tag-based caching, lazy scheduled publishing)
extensions/            where your own blocks plug in
```

**Firestore:** `posts` (+ `revisions`), `categories`, `tags`, `media`, `reusableBlocks`, `themes`, `users`,
`settings/site` (+ `settingsHistory`), `customCode` (+ `versions`), `system/setup`. Posts and pages share the `posts` collection (`type`).
An article’s blocks live in the document (1 MB limit; the editor warns near it).

**Caching:** pages are ISR (60 s). Saving, publishing, settings changes and code publishing call `/api/revalidate` (tag-based) so changes
appear immediately; `Tools → Clear caches` rebuilds everything.

### Extending

Create a custom block in three small steps (see `extensions/`): `registerBlock()` (definition) and `registerBlockRender()` (public output) in
`extensions/blocks.ts`; `registerBlockEdit()` (editor UI) in `extensions/editors.tsx`; optional inspector fields in
`components/editor/fields.ts`. Settings screens are built from small field schemas (`components/admin/SchemaForm.tsx`), so new options are a few lines.
Add macro packages in `lib/math/packages.ts`, theme presets in `lib/defaults.ts`, article sections in `components/site/PostView.tsx`.

---

## 7. Troubleshooting

* **“Setup is disabled”** — the `SETUP_KEY` secret is missing on the server. **“An administrator already exists”** — sign in instead.
* **Pages show defaults / empty lists** — Firestore or Admin credentials are not reachable; check the backend’s service account has Firestore access.
* **A change does not show** — wait ~60 s or use *Tools → Clear caches*. **A script broke the site** — open any URL with `?nocustom=1`, then fix or disable it.
* **Fonts** — Google Fonts load from `fonts.googleapis.com`; for self-hosting add `@font-face` in *Custom code → CSS* and choose “Custom CSS font stack” in Appearance.
* **Images** — Firebase Storage images use `next/image`; other hosts are served as plain lazy images.

---

## 8. What has and has not been verified

This code base was produced in an environment **without network access**, so `npm install`, `next build`, and live Firebase were not available. What was done instead:

* all 94 TypeScript/TSX files parse, and every page, route and component bundles with all internal imports resolved;
* 18 automated tests, shipped as `npm test` (preamble parser, numbering and cross-references, sanitiser, CSS filter, block tree operations, scope matching, theme CSS);
* **241 checks against real KaTeX 0.16** (included in `npm test`): every macro of every built-in package, every palette template, every commutative-diagram template and every
  numbering/environment combination renders without error; the `\tag{\htmlId{…}}` anchoring approach was confirmed to work;
* a server-side render of a full article (theorems, proofs, labels, diagrams, tables, embeds, sandboxed HTML, reusable blocks, hostile inputs) through the real
  components, asserting output and that script/`javascript:`/CSS-`url()` payloads are neutralised;
* 32 behaviours of the block editor driven in a real headless Chromium (typing, `$…$` auto-maths, Enter splitting, slash inserter, nested theorem editing, equation
  numbering and labels, error hints, list editing, formatting, inline-maths dialog, reorder/delete/undo) with zero console errors; and a smoke test of all 15 admin
  screens (customizer publish, tabs, math test bench, post editor sidebar and preview mode, code editor).

**Not exercised:** a real `next build`, Firebase Auth/Firestore/Storage/App Hosting round-trips, the CodeMirror extensions (stubbed in browser tests), and Firestore rules in the emulator.
Expect to spend a little time on first-run issues (most likely a version-specific type error or an icon name); `npm run typecheck` will point to them. Running
`firebase emulators:start` with the supplied rules is a good next check.

## 9. Known limitations

* KaTeX does not support TikZ, xy-pic, `\label`/`\ref` natively (the platform adds them), `subequations` or `multline` (approximated).
* Block content lives in the post document (1 MB). Very large books should be split into several posts.
* Scheduled publishing is lazy (≤ ~1 min) unless you add the Cloud Scheduler job.
* No comments, newsletter or multi-language features; no redirect manager.
