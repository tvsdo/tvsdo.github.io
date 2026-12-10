# FO MANAGEMENT SYSTEM (GitHub Pages + Google Apps Script Edition)

## Package Contents
- `index.html`, `styles.css`, `app.js` — Ready to upload directly to **GitHub Pages** (or embed in Google Sites).
- `apps-script/Code.gs`, `apps-script/Index.html`, `apps-script/Styles.html`, `apps-script/Scanner.html`, `apps-script/JavaScript.html` — Google Apps Script backend & native Web App files.

## Step 1: Deploy Google Apps Script Backend (Database + Drive Vault)
1. Create a Google Sheet named `FO_Management_System_DB` and open **Extensions → Apps Script**.
2. Paste `apps-script/Code.gs` into `Code.gs` (and optionally add the HTML files inside `apps-script/` if you also want native Apps Script hosting).
3. Click **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Copy the generated **Web app URL** (`https://script.google.com/macros/s/.../exec`).

## Step 2: Host on GitHub Pages
1. Create a new public GitHub repository (e.g., `fo-management-system`).
2. Upload `index.html`, `styles.css`, `app.js`, and `README.md` to the root of the repository.
3. Go to **Settings → Pages → Build and deployment → Source: Deploy from a branch (`main` / `/root`) → Save**.
4. Open your GitHub Pages URL (`https://<username>.github.io/fo-management-system/`), click **Configure Apps Script API URL**, and paste your Web App URL from Step 1.
5. Complete **CREATE SUPER ADMIN** on first launch.
