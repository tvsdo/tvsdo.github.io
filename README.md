<div align="center">

# 📋 Sajo AI — Customer Data Entry Portal

**Smart Sanction Letter OCR Scanner & Live Google Sheets Cloud Database**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Google Sheets](https://img.shields.io/badge/Google%20Sheets-34A853?style=for-the-badge&logo=google-sheets&logoColor=white)](https://sheets.google.com)
[![Apps Script](https://img.shields.io/badge/Apps%20Script-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://script.google.com)

<p>
  Zero-cost, serverless customer data entry and loan tracking portal powered by <b>Tesseract.js OCR</b> and <b>Google Sheets</b>. Built for mobile &amp; desktop with instant GitHub Pages / Google Sites deployment.
</p>

</div>

---

## ✨ Key Features

- 🤖 **Sajo AI Sanction Letter Scanner** — Upload any sanction letter image to auto-extract Dealer Name, Loan ID, Customer Name, Mobile Number, PIN Code, Address, Product Model, Cost, and DP Amount using in-browser OCR.
- 📊 **Live KPI Dashboard** — Real-time metrics for Total Customers, Total Product Cost, Total DP Collected, and Net Financed Amount.
- ☁️ **Google Sheets Cloud Sync** — Every entry is stored directly in Google Sheets via a Google Apps Script REST API (`Customers`, `Staff_Users`, and `Dashboard` tabs).
- 🔍 **Instant Search & Month Filter** — Filter customer records by Name, Loan ID, Mobile, Dealer, Product, or Entry Month.
- 🔐 **Staff Login & Registration** — Staff members can register and sign in to tag entries under their name.
- 🛡️ **Super Admin Panel & Excel Export** — PIN-protected Super Admin controls to download full or filtered databases as `.xlsx` spreadsheets and delete records permanently.
- 📱 **Mobile-First Responsive UI** — Clean, fast single-file HTML interface that works smoothly on both smartphones and desktops.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Single-File HTML5, Modern CSS3, Vanilla JavaScript |
| **OCR Engine** | [Tesseract.js v5](https://github.com/naptha/tesseract.js) (Client-Side) |
| **Excel Export** | [SheetJS (xlsx)](https://sheetjs.com/) |
| **Backend API** | Google Apps Script (Web App JSON API) |
| **Database** | Google Sheets (`Customers`, `Staff_Users`, `Dashboard`) |
| **Hosting** | GitHub Pages / Google Sites / Netlify |

---

## 🚀 Quick Setup & Deployment

### 1. Google Sheets Database
Create a Google Sheet with 3 tabs:
- **`Customers`** — Columns: `Record ID`, `Timestamp`, `Entry Date`, `Dealer Name`, `Loan ID`, `Customer Name`, `Mobile Number`, `PIN Code`, `Customer Address`, `Product Brand & Model`, `Product Cost (INR)`, `DP Amount (INR)`, `Remarks`, `Entered By`
- **`Staff_Users`** — Columns: `Username`, `Password`, `Role`, `Location`, `Email`, `Created At`
- **`Dashboard`** — Live summary formulas linked to `Customers`

### 2. Google Apps Script API
1. Open **Extensions → Apps Script** from your Google Sheet.
2. Paste the API `Code.gs` script and click **Save**.
3. Go to **Deploy → New deployment → Web app**.
4. Set **Execute as:** `Me` and **Who has access:** `Anyone`.
5. Copy the generated Web App URL (`https://script.google.com/macros/s/.../exec`).

### 3. Connect & Host Frontend
1. Open `index.html` and replace `SCRIPT_API_URL` with your Web App URL:
   ```javascript
   const SCRIPT_API_URL = "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL";
​<div align="center">

Made with ❤️ by <b>Biswajit Das</b> · Powered by Google Sheets & Sajo AI

</div>


