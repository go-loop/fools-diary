# Setting up The Fools’ Diary (free, no credit card)

This version runs entirely on free plans:

| Part | Service | Plan |
|---|---|---|
| Sign-in (you and your writers) and the database | Firebase Authentication + Firestore | **Spark** (free, no card) |
| Hosting | Vercel | **Hobby** (free) |
| Images | Cloudinary | **Free** |
| Timed publishing (optional) | cron-job.org | free |
| Newsletter email (optional) | Brevo or Resend | free tier |

Do the stages in order. Stages 1–4 put the site online. The rest can wait.
Never commit passwords, API keys or the service-account file.

**Who can sign in?** Only people you invite from the dashboard’s **Users** screen (writers and editors). Readers do not
sign in. They leave comments by typing a name and an email address.

## Stage 0: What you need

- Node.js 22 or newer and Git (free)
- A Google account (for Firebase) and a GitHub account (Vercel deploys from it)
- Free accounts at [vercel.com](https://vercel.com) and [cloudinary.com](https://cloudinary.com)

> **Vercel Hobby is for personal, non-commercial sites.** If the site starts earning money (ads, paid subscriptions),
> Vercel expects you to move to a paid plan. Until then, Hobby is fine.

## Stage 1: Create the Firebase project (stay on Spark)

1. [console.firebase.google.com](https://console.firebase.google.com) → **Add project**. **Do not upgrade it.** Spark is the free plan.
2. **Project settings → Your apps → Web (`</>`)**. Register the app and keep the config values on screen.
3. **Authentication → Sign-in method:** enable **Email/Password**.
4. **Firestore Database → Create database**, in **production mode**. Pick a region (it cannot be changed later).
5. **Authentication → Settings → User actions:** untick **Enable create (sign-up)**, so strangers cannot make accounts.

There is no Storage step: images are on Cloudinary instead.

## Stage 2: Create the Cloudinary account

1. Sign up at [cloudinary.com](https://cloudinary.com) (free plan, no card).
2. On the dashboard, note the **Cloud name**. Then **Settings → API Keys** shows the **API key** and **API secret**.
3. Only if you will upload PDFs: **Settings → Security**, tick **PDF and ZIP files delivery**. It is off by default on new
   accounts, and PDFs will not open until you turn it on. Images do not need this.

The free plan allows files up to 10 MB each. The dashboard resizes big photos to 2400 px before uploading.

## Stage 3: Run it on your computer

1. Unzip the project and open a terminal in it.
2. Install, and make the settings file:
   ```bash
   npm install
   cp .env.example .env.local        # Windows: copy .env.example .env.local
   ```
3. **Firebase → Project settings → Service accounts → Generate new private key.** Save it as `key.json` *outside* the
   project folder and turn it into one line:
   ```bash
   node -e "console.log(JSON.stringify(require('/full/path/to/key.json')))"
   ```
4. Fill in `.env.local`:
   - the four `NEXT_PUBLIC_FIREBASE_*` values from Stage 1, step 2
   - `NEXT_PUBLIC_SITE_URL=http://localhost:3000`
   - `FIREBASE_SERVICE_ACCOUNT=` the single line from step 3
   - `SETUP_KEY=` a long random string: `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` from Stage 2
   - `AVATAR_SALT=` any random text (optional, but recommended)
5. Put your Firebase project id in `.firebaserc`, then publish the security rules and indexes (works on Spark):
   ```bash
   npm i -g firebase-tools
   firebase login
   npm run deploy:rules
   ```
6. Check, build and start:
   ```bash
   npm test
   npm run build
   npm run dev
   ```
   **This code has not been built in the environment it was edited in.** If `npm run build` or `npm test` fails,
   copy the whole error to Claude.
7. Open <http://localhost:3000/admin/login>. Enter your name, email, a password and the setup key.
   That account becomes the administrator, and setup then closes for good.
8. Upload a picture under **Media** to confirm Cloudinary works.

## Stage 4: Put it online on Vercel

1. Put the project on GitHub (a private repository is fine). Check that `key.json` and `.env.local` are **not** included.
2. [vercel.com](https://vercel.com) → **Add New → Project** → import the repository. Vercel detects Next.js by itself.
3. Before pressing Deploy, open **Environment Variables** and add every name from your `.env.local`:
   the four `NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_SERVICE_ACCOUNT` (paste the one line), `SETUP_KEY`,
   the three `CLOUDINARY_*`, `AVATAR_SALT`, and `NEXT_PUBLIC_SITE_URL` (for now, any `https://example.com`).
4. Press **Deploy**. When it finishes, copy your address (it ends in `.vercel.app`, or add your own domain under
   **Settings → Domains**).
5. Set `NEXT_PUBLIC_SITE_URL` to that address (`https://…`, no trailing slash) and **Redeploy** (Deployments → ⋯ → Redeploy).
   This value is built into the site, so a redeploy is needed. Links in emails, the sitemap and the feed use it.
6. **Firebase → Authentication → Settings → Authorized domains:** add your Vercel address.

Check: open the site, sign in at `/admin`, publish a test post with an image, then leave a comment from a private
window and approve it under **Comments**.

## How comments work

- Readers must enter a **name** and an **email**. The email is never shown publicly.
- Every new comment waits in **Comments → Waiting** until you approve it. (**Settings → Readers → New comments** is set to
  “Wait for approval”; please leave it that way.) Comments with links, or sent suspiciously fast, are held even if you
  switch to automatic. Obvious spam goes to the Spam tab.
- Each commenter gets a generated **avatar** like WordPress’s identicons: a coloured pattern made from their email.
  The same person always gets the same icon. It is made on the site itself, so no email or image is sent to Gravatar
  or anyone else.
- To get an email when a comment arrives, finish Stage 6 and set **Settings → Readers → Email me about new comments at**.

## Free-plan limits worth knowing

| Limit | Allowance | What it means for you |
|---|---|---|
| Firestore reads | 50,000 / day | Pages are cached for 5 minutes (the post list 15), so a normal blog is far below this. |
| Firestore writes | 20,000 / day | Each reader’s view or “finished reading” costs about 4 writes. That is roughly **2,500–5,000 readers a day**. If you ever get close, switch off **view counts** and **applause** in **Settings → Readers** to remove nearly all of them. |
| Firestore storage | 1 GiB | Plenty for text. |
| Cloudinary | about 25 credits a month (storage and bandwidth) | Thousands of images. Check the dashboard if you publish lots of large pictures. |
| Vercel Hobby | fair-use limits, non-commercial | See the note in Stage 0. |

The Firestore daily counters reset at midnight US Pacific time.

## Stage 5: Publish scheduled posts on time (optional, free)

Without this, scheduled posts appear within about 15 minutes of their time. For exact timing:

1. Add `CRON_SECRET` (a long random string) to Vercel’s environment variables and redeploy.
2. Create a free account at [cron-job.org](https://cron-job.org) → **Create cronjob**:
   - URL: `https://YOUR-SITE/api/cron/publish`
   - Schedule: every 1 minute (every 5 is fine too)
   - **Advanced → Request method:** `POST`
   - **Advanced → Headers:** name `Authorization`, value `Bearer YOUR_CRON_SECRET`
3. Use **Test run**. A reply of `{"published":0}` means it works.

## Stage 6: Newsletter and email alerts (optional)

**Choose a service.**
- **Resend** needs a domain you own and have verified there.
- **Brevo** can start without a domain. With a free address such as Gmail it replaces your sender address with its own,
  which looks less professional and is more likely to land in spam.

Free tiers have daily limits (Brevo’s is about 300 emails a day; check the current figure). If you have more subscribers,
the newsletter pauses and you press **Resume** the next day.

1. Create the account, verify your sender (or domain), and create an API key.
2. In Vercel’s environment variables add `EMAIL_PROVIDER` (`brevo` or `resend`), `EMAIL_API_KEY` and `EMAIL_FROM`, then redeploy.
3. Dashboard → **Newsletter**: choose a published post and press **Send me a test**. Check spam too.
4. When the test arrives: **Settings → Newsletter → Show sign-up forms**.

Many countries require a postal address or sender identity in newsletters. Put yours in
**Settings → Newsletter → Note at the bottom of every email**, after checking what applies to you.

## Stage 7: Optional extras and making it yours

**Analytics.** The dashboard’s **Insights** works with no setup. It leaves out visits from any browser that has signed in
to the dashboard, so test it from a private window. For Google Analytics as well, paste the **Measurement ID** (`G-…`) into
**Settings → Readers**, keep **Ask readers before loading** on, and mention it in a privacy page.

**Make it yours:** your profile (name, biography, photo), **Settings → General** (title, tagline, language),
**Appearance** (theme, menus), **Settings → Editor** (turn on review if others will write for you).
A title written only in a non-Latin script gets the address `untitled`, so type a Latin URL slug before publishing.

## Keeping it healthy

- Run `npm update next`, then `npm run build`, commit and push whenever Next.js publishes a security release.
- Back up from the dashboard’s **Tools → Back up and move** now and then. Images stay on Cloudinary.

## If something goes wrong

| Symptom | Likely cause |
|---|---|
| “Image storage is not set up yet” | one of the three `CLOUDINARY_` values is missing on the server (add it, redeploy) |
| Upload says “Invalid Signature” | the Cloudinary **API secret** is wrong or has a stray space |
| Upload says a format is not allowed | only administrators can upload SVG and PDF; others can upload JPG, PNG, WebP, GIF, AVIF |
| A PDF will not open | Cloudinary **Settings → Security → PDF and ZIP files delivery** is off (Stage 2) |
| “Setup is disabled” | `SETUP_KEY` is not reaching the server |
| “An administrator already exists” | sign in instead |
| Empty site or default title | wrong Firebase values, or the service-account JSON is not on one line |
| Sign-in fails on the live site | the Vercel address is missing from Firebase **Authorized domains** |
| Changes do not show | saving in the dashboard refreshes at once; otherwise **Tools → Clear caches** |
| Comments or newsletter actions fail with a permission error | run `npm run deploy:rules` again |
| Everything fails late in the day | the Firestore free daily quota ran out (see the table above); it resets at midnight Pacific |

When asking for help, copy the exact error text and say which stage and step you are on. Remove any keys first.
