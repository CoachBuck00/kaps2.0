# KAPS setup guide (no experience needed)

You need: a computer, an email address, about an hour. Make free accounts at github.com, supabase.com and dash.cloudflare.com. Never add a credit card or choose a paid plan. Button names on these sites change now and then; pick the closest match.

## Part 1: Unzip
Double-click `kaps.zip` (Windows: right-click > Extract All). Open the `kaps` folder.

## Part 2: Supabase (database and sign in)
1. supabase.com > **New project**. Name it `kaps`, choose the Free plan and a West US region. Save the database password somewhere safe. Wait until it finishes.
2. Left menu > **SQL Editor** > **New query**. Open `supabase/setup.sql` in Notepad or TextEdit, copy everything, paste, press **Run**. You should see "Success". Run it only once.
3. **Authentication** > sign-in settings: turn **Allow new users to sign up** OFF. This stops strangers making accounts.
4. **Authentication** > **Users** > **Add user** > **Create new user**. Enter your email and a strong password, tick **Auto Confirm User**.
5. Back in **SQL Editor**, paste `supabase/make-admin.sql`, replace `you@example.com` with your email, press **Run**.
6. Repeat step 4 for each coach. They are coaches automatically and cannot edit.
7. Find and copy two values (the **Connect** button, or **Project Settings** > **API Keys**):
   - Project URL, like `https://abcd1234.supabase.co`
   - Publishable key, starting `sb_publishable_` (older projects call it `anon public`)

   NEVER use the **secret** or **service_role** key anywhere in this app.

## Part 3: GitHub (stores your code)
1. github.com > **+** (top right) > **New repository**. Name `kaps`, choose **Private**, press **Create repository**.
2. Click the link **uploading an existing file**.
3. Select everything INSIDE the `kaps` folder (Ctrl+A or Cmd+A) and drag it onto the page. `package.json` must be at the top level, not inside another folder.
4. Press **Commit changes**. Check that you see `src`, `public`, `supabase` and `package.json`.

## Part 4: Cloudflare Pages (the website)
1. dash.cloudflare.com > **Workers & Pages** (may be under **Compute**) > **Create application**. Choose **Pages** (look for a small "Looking to deploy Pages? Get started" link), then **Import an existing Git repository**.
2. Connect GitHub, allow access to `kaps`, select it, press **Begin setup**.
3. Settings:
   - Project name: `omhs-kaps` (this becomes your web address; try another if taken)
   - Production branch: `main`
   - Framework preset: `React (Vite)`
   - Build command: `npm run build`
   - Build output directory: `dist`
4. Open **Environment variables** and add three:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_KEY` = your publishable key
   - `NODE_VERSION` = `22`
5. Press **Save and Deploy**. After a few minutes you get an address like `https://omhs-kaps.pages.dev`.

## Part 5: Test
Open the address, sign in, tap a lift, pick a problem. You should see **Edit** at the top. Press it, tap any outlined text to change it, then **Done**. Sign in as a coach on another phone: the change shows, and there is no Edit button.

## Part 6: Add to phone home screen
- iPhone: open the address in **Safari** > Share button > **Add to Home Screen**.
- Android: open in **Chrome** > three dots > **Add to Home screen** or **Install app**.

After one successful visit with signal, the exercises also open with a weak connection. Saving edits needs internet.

## Making updates
- Wording and video links: use **Edit** in the app.
- Code or exercises: in GitHub open the file, press the pencil, change it, **Commit changes**. Cloudflare redeploys by itself in a few minutes.
  - Exercises are in `src/data.ts`. In the `E1` list, add a line: `Name|cause codes|type|lifts|equipment|problems`, for example `Paused hip thrust|PG|s|d|barbell|Difficulty completing lockout`. Cause codes are the letters in `C0`. Type: s strength, t technique, c control, m mobility. Lifts: s, b, d. Problem names must match exactly.
- A broken change: Cloudflare keeps the old site running if the build fails. To undo a bad one: your project > **Deployments** > an earlier one > **...** > **Rollback**.

## Staying at $0, and backups
- **Supabase pauses free projects after about a week of low activity** (summer, breaks). Sign-in then stops working. Open the Supabase dashboard > your project > **Resume project**. Nothing is lost if you do it within the restore window (Supabase's pages give 90 days or more; don't wait).
- Have coaches use it weekly in season. You get a warning email before a pause.
- Backups: the free plan has none you should rely on. Monthly, in **Table Editor** open `wording` and `videos` and export each as CSV. GitHub already holds your code.
- Cloudflare's free plan allows 500 builds a month, far more than you need.

## Accounts
Add or remove coaches in Supabase > **Authentication** > **Users**. There is no "forgot password" screen: delete the user and add them again.

## Privacy
The app stores no athlete information. Keep it that way unless your school approves otherwise. The exercise text is part of the website's files, so sign-in protects editing, not secrecy of the exercises.

## Troubleshooting
- "Setup needed": a variable name is wrong. Fix it, then **Deployments** > **Retry deployment**.
- "Invalid login credentials": check the user exists and was auto-confirmed.
- Build failed: check `package.json` is at the top of the repository and `NODE_VERSION` is 22.
