# Tuskova Global: website + recruiting app (V1)

| Folder | What it is | Where it runs |
|---|---|---|
| `frontend/` | Website, all-roles page, role pages, apply flow, recruiter dashboard, Tuko chatbot | GitHub Pages, on tuskovaglobal.com |
| `backend/` | Google Apps Script that stores everything in the tuskova.talent@gmail.com Drive | Google (free), signed in as tuskova.talent@gmail.com |

`preview/Tuskova-preview.html` is the whole frontend in one file (demo mode). `build_preview.py` regenerates it.

## Rules built in
- Each role takes **10 applications per round** (editable per role). The 10th closes it automatically. It reopens only when a recruiter reopens it, which starts a fresh round.
- A candidate can apply to a role **once, ever**. They can apply to **three roles within two months**; after that they can apply again from the date shown to them.
- Entering `tuskova.talent@gmail.com` at the apply gate leads to recruiter sign-in: password, then a 6-digit code emailed to that inbox.
- A role can only be open once it has a **work mode, duration and compensation** (dropdowns in the dashboard).
- Until the backend is connected, the site runs in **demo mode** with sample data. Demo recruiter password: `demo-admin`.

## Deploy, in this order

### Part 1: backend (signed in as tuskova.talent@gmail.com)
1. Open https://script.google.com, click **New project**, name it `Tuskova Recruiting`.
2. **Project Settings**: tick **Show "appsscript.json" manifest file in editor**.
3. Create five script files named `Config`, `Util`, `Public`, `Admin`, `Main` and paste in the matching `backend/*.gs` files. Replace the contents of `appsscript.json` with `backend/appsscript.json`.
4. In `Config.gs`, find `setAdminPassword`. Replace `PASTE-A-STRONG-PASSWORD-HERE` with a password of 12+ characters. Choose `setAdminPassword` in the function menu and click **Run**. Approve the permissions (Google warns the app is unverified: **Advanced > Go to Tuskova Recruiting**). Then **delete the password from the file**.
5. Choose `setup` and **Run**. It creates the Drive folder, the database Sheet and the 14 starting roles as **drafts**.
6. **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and copy the **Web app URL** (ends in `/exec`).
7. Open the URL in a browser: you should see `{"ok":true,"data":{"pong":true}}`.

### Part 2: connect the website
Open `frontend/assets/js/config.js` and paste the URL into `API_URL`. Demo mode switches off by itself.

### Part 3: GitHub Pages on tuskovaglobal.com
1. On GitHub, create a repository (for example `tuskova-website`) in the account or organization where the domain is verified. Public is fine; the site has no secrets.
2. Upload the **contents of the `frontend` folder** so `index.html` sits at the top of the repository (**Add file > Upload files**). Include the hidden files `CNAME` and `.nojekyll`. If your browser hides them, create each with **Add file > Create new file**: `CNAME` containing `tuskovaglobal.com`, and an empty `.nojekyll`.
3. **Settings > Pages**. Source: **Deploy from a branch**, Branch: `main`, folder `/ (root)`. Save.
4. In the same page, under **Custom domain**, enter `tuskovaglobal.com` and **Save**.
5. At your domain registrar's DNS settings, remove any old `A`, `AAAA` or `CNAME` records for `@` and `www`, then add:
   - `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `AAAA` records for `@` (optional): `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - `CNAME` for `www`: `<your-github-username-or-org>.github.io`
   - Keep the `TXT` record GitHub gave you when you verified the domain.
   GitHub publishes these values in its docs ("Managing a custom domain for your GitHub Pages site"); confirm them there if anything looks different.
6. Back in **Settings > Pages**, wait for the green "DNS check successful" (minutes to a few hours), then tick **Enforce HTTPS**.

### Part 4: open the roles
1. Visit `tuskovaglobal.com/#/admin`, sign in with your password and the emailed code.
2. **Roles** tab: the 14 draft roles show a banner. Click **Complete and publish**, choose work mode, duration and compensation, and publish. Edit any single role afterwards to change its details.

## Test before sharing the link
1. Apply to a role from a personal email with a real PDF. Check the Drive folder and Sheet.
2. Confirm the confirmation email arrives, and the new-application email reaches tuskova.talent@gmail.com.
3. Apply to the same role again: blocked. Apply to two more roles, then a fourth: the limit message with a date.
4. Enter tuskova.talent@gmail.com at the apply gate: recruiter sign-in works.
5. Set a role's limit to 2, fill it from two emails, confirm it closes. Reopen it and confirm a fresh round.

## Changing things later
- Roles, descriptions, limits, compensation: recruiter dashboard.
- Backend code: edit in Apps Script, then **Deploy > Manage deployments > Edit > New version**. The URL stays the same.
- Website: edit files in the repository; GitHub Pages republishes in about a minute.
- Forgot the password: run `setAdminPassword` again.

## Known limits
- Gmail allows about 100 emails per day from Apps Script. Enough for an internship intake.
- Five wrong recruiter passwords lock sign-in for everyone for 15 minutes.
- Role pages use `#/roles/...` addresses, so search engines index the home page only.
- The contact form prepares an email to the talent inbox (Gmail, mail app or copy) because a static site cannot send mail itself.
- Social links: Instagram and LinkedIn use the exact addresses you gave; X and YouTube were built from the handle `@TuskovaGlobal` (`x.com/TuskovaGlobal`, `youtube.com/@TuskovaGlobal`). Check they open the right pages.
- Have the privacy wording reviewed before collecting real applications.
