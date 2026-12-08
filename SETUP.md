# Setting up The Fools’ Diary

Do the stages in order. Stages 1–4 put the site online. Stage 5 (email) can wait.
Never commit passwords, API keys or the service-account file: this repository is public.

## Stage 0: What you need

| Thing | Why | Cost |
|---|---|---|
| Node.js 22 or newer, Git | build and run the project | free |
| A Google account and a Firebase project on the **Blaze** plan | hosting and file storage require it | needs a card; a small blog usually stays within the free allowances |
| Firebase CLI: `npm i -g firebase-tools`, then `firebase login` | deploy rules and secrets | free |
| An email service (Brevo or Resend) | newsletter and comment alerts only | free tier |

Right after upgrading to Blaze, set a **budget alert** (Google Cloud console → Billing → Budgets & alerts).
An alert warns you; it does not stop charges.

## Stage 1: Create the Firebase project

1. [console.firebase.google.com](https://console.firebase.google.com) → **Add project**, then upgrade it to **Blaze**.
2. **Project settings → Your apps → Web (`</>`)**. Register the app and keep the config values on screen.
3. **Authentication → Sign-in method:** enable **Email/Password**. Google is optional.
4. **Firestore Database → Create database**, in **production mode**.
5. **Storage → Get started**.

**Region.** You cannot change it later. `us-central1` for everything is the simplest choice, and the free Storage
allowance applies only to `us-central1`, `us-east1` and `us-west1`. If most readers are far from the US and speed matters
more, choose a nearer region and keep Firestore and App Hosting close to each other.

## Stage 2: Run it on your computer

1. Unzip the project over your clone of the repository (or use the unzipped folder as it is).
2. Install, and make the settings file:
   ```bash
   npm install
   cp .env.example .env.local        # Windows: copy .env.example .env.local
   ```
3. **Project settings → Service accounts → Generate new private key.** Save it as `key.json` *outside* the project
   folder and turn it into one line:
   ```bash
   node -e "console.log(JSON.stringify(require('/full/path/to/key.json')))"
   ```
4. Fill in `.env.local`:
   - the five `NEXT_PUBLIC_FIREBASE_*` values from Stage 1, step 2
   - `NEXT_PUBLIC_SITE_URL=http://localhost:3000`
   - `FIREBASE_SERVICE_ACCOUNT=` the single line from step 3
   - `SETUP_KEY=` a long random string. This prints one:
     `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`
5. Put your project id in `.firebaserc`, then publish the security rules and database indexes:
   ```bash
   npm run deploy:rules
   ```
6. Check, build and start:
   ```bash
   npm test
   npm run build
   npm run dev
   ```
   **`npm run build` has never been run on this code.** If it or `npm test` fails, copy the whole error to Claude.
7. Open <http://localhost:3000/admin/login>. Enter your name, email, a password and the setup key.
   That account becomes the administrator, and setup then closes for good.

Local and live use the same database, so this administrator also works on the live site.

## Stage 3: Put it online

1. Fill in `apphosting.yaml`: replace every `REPLACE_ME`. Leave the commented lines alone for now.
2. Commit and push, including `package-lock.json`:
   ```bash
   git add -A
   git status          # check that no key.json or .env.local is listed
   git commit -m "Add comments, newsletter and more; set up Firebase"
   git push
   ```
3. Store the setup key as a secret (paste the same `SETUP_KEY` when asked):
   ```bash
   firebase apphosting:secrets:set fools-diary-setup-key
   ```
4. Create the hosting backend, connect your GitHub repository, and name it `fools-diary`:
   ```bash
   firebase apphosting:backends:create
   ```
5. Let the backend read the secret:
   ```bash
   firebase apphosting:secrets:grantaccess fools-diary-setup-key --backend fools-diary
   ```
   If the first rollout failed before this step, start a new one (console → **App Hosting → Create rollout**).

## Stage 4: Finish the address

1. Copy your site address from **App Hosting** (it ends in `.hosted.app`), or connect your own domain there.
2. Set `NEXT_PUBLIC_SITE_URL` in `apphosting.yaml` to that address (`https://…`, no trailing slash), commit and push.
   Links in emails, the sitemap and the feed use it.
3. **Authentication → Settings → Authorized domains:** add the same domain (needed for Google sign-in).
4. Recommended: **Authentication → Settings → User actions**, untick **Enable create (sign-up)**.
   Invite writers from the dashboard’s **Users** screen instead.

Check: open the site, sign in at `/admin`, publish a test post, leave a comment from a private window,
and approve it under **Comments**.

## Stage 5: Newsletter and email alerts (optional)

**Choose a service.**
- **Resend** needs a domain you own and have verified there.
- **Brevo** can start without a domain. With a free address such as Gmail it replaces your sender address with its own,
  which looks less professional and is more likely to land in spam. A domain of your own is much better.

Free tiers have daily limits (Brevo’s is about 300 emails a day; check the current figure). If you have more subscribers
than that, the newsletter pauses and you press **Resume** the next day.

1. Create the account, verify your sender (or domain), and create an API key.
2. Store the key:
   ```bash
   firebase apphosting:secrets:set fools-diary-email-key
   firebase apphosting:secrets:grantaccess fools-diary-email-key --backend fools-diary
   ```
3. In `apphosting.yaml`, uncomment the three `EMAIL_*` entries (nine lines). Set `EMAIL_PROVIDER` (`brevo` or `resend`)
   and `EMAIL_FROM`. Commit and push.
4. Dashboard → **Newsletter**: choose a published post and press **Send me a test**. Look in your spam folder too.
5. When the test arrives: **Settings → Newsletter → Show sign-up forms**.
6. For comment alerts: **Settings → Readers → Email me about new comments at** (at most 20 alerts a day).

Many countries require a postal address or sender identity in newsletters. Put yours in
**Settings → Newsletter → Note at the bottom of every email**, after checking what applies to you.

## Stage 6: Optional extras

**Analytics.** The dashboard’s **Insights** works with no setup. It leaves out visits from any browser that has signed in
to the dashboard, so test it from a private window.
For Google Analytics as well (countries, live visitors and more):
1. [analytics.google.com](https://analytics.google.com) → **Admin → Create property → Web data stream** for your site address.
2. Copy the **Measurement ID** (`G-…`) into **Settings → Readers**.
3. Leave **Ask readers before loading** switched on, and say in a privacy page that you use Google Analytics.

**Publish scheduled posts to the exact minute.** Without this they usually appear within about a minute of a visit.
1. `firebase apphosting:secrets:set fools-diary-cron-secret`, then `grantaccess` as above.
2. Uncomment the `CRON_SECRET` entry in `apphosting.yaml`, commit and push.
3. Create the job (needs the `gcloud` tool, or use Cloud Scheduler in the console):
   ```bash
   gcloud scheduler jobs create http fools-diary-publish --location=us-central1 \
     --schedule="* * * * *" --uri="https://YOUR-SITE/api/cron/publish" --http-method=POST \
     --headers="Authorization=Bearer YOUR_CRON_SECRET"
   ```

**Clean up rate-limit records automatically:**
```bash
gcloud firestore fields ttls update expireAt --collection-group=rateLimits --enable-ttl
```

## Stage 7: Make it yours

- **Your profile:** name, biography and photo for your author page.
- **Settings → General:** title, tagline and language. **Appearance:** theme and menus.
- **Settings → Readers:** comments, moderation, applause, view counts, sharing.
- **Settings → Editor:** turn on review if other people will write for you.
- **Article addresses:** a title written only in a non-Latin script (Hindi, for example) gets the address `untitled`.
  Type a Latin URL slug for such posts before publishing.

## Keeping it healthy

- A Next.js security release was expected around 15 December 2026. After it, run `npm update next`, then
  `npm run build`, commit and push. Repeat for later security releases.
- Back up the database now and then (Firestore → Disaster recovery, or scheduled exports).

## If something goes wrong

| Symptom | Likely cause |
|---|---|
| Rollout fails mentioning a secret | the secret does not exist, or `grantaccess` was not run |
| “Setup is disabled” | `SETUP_KEY` is not reaching the server |
| “An administrator already exists” | sign in instead |
| Empty site or default title | wrong project values, or the server cannot reach Firestore |
| Test email rejected | sender or domain not verified, or wrong key or provider name |
| Comments or newsletter actions fail with a permission error | run `npm run deploy:rules` again |

When asking for help, copy the exact error text and say which stage and step you are on. Remove any keys first.
