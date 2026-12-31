# MathRise Academy website

A static site (HTML, CSS, JavaScript). No build step and no server code.
Address once published: https://ahmeoo9.github.io/MathRise/

To view it on your computer, unzip and double-click `index.html`.

## 1. Add your contact details

Edit **only** `js/config.js`, in any text editor or on GitHub (open the file, click the pencil).

| Setting | What to enter |
|---|---|
| `whatsappNumber` | Country code then number, digits only (`91` followed by 10 digits for India) |
| `contactEmail` | Your academy email |
| `whatsappCommunityUrl` | `https://chat.whatsapp.com/...` invite, or a WhatsApp channel link |
| `appsScriptUrl` | The Web App address ending in `/exec` (section 2) |
| `academyName`, `tagline` | Used in the footer and messages (headings are in `index.html`) |

Keep the quotation marks and commas. Anything missing or in the wrong format shows as "coming soon" and never links to a fake destination.

## 2. Connect registration to Google Sheets

Parents fill in the form on your website. Google Apps Script saves it to your Sheet in the background.

1. Sign in to the Google account that should own the data. Create a Google Sheet, for example "MathRise Registrations". An existing Sheet also works: the script adds its own tab called `Registrations`.
2. In **File > Settings**, set the time zone to India (GMT+05:30) so timestamps are correct.
3. In the Sheet, open **Extensions > Apps Script**. Delete the sample code, paste all of `apps-script/Code.gs`, and save. Leave `SPREADSHEET_ID` empty.
4. Choose **Deploy > New deployment**, select type **Web app**, and set **Execute as: Me** and **Who has access: Anyone**.
5. Click **Deploy** and authorise. Google may warn that the app is unverified because it is your own new script; continue through the advanced option only for this script that you pasted yourself.
6. Copy the **Web app URL** (ends in `/exec`).
7. Health check: open that URL in a private browser window. You should see `{"ok":true,"service":"MathRise registration","sheet":"connected"}`.
8. Paste the URL into `appsScriptUrl` in `js/config.js` and upload the file.
9. On the published site, send one test registration and check that the row appears. Then delete the test row.

**If you change `Code.gs` later:** use **Deploy > Manage deployments**, edit the deployment and pick **New version**. This keeps the same URL.

### Limits to know about
- "Anyone" must be available. Some school or company Google accounts block it; use a personal Google account if so.
- The form sends plain text on purpose. Apps Script cannot answer the browser's preflight check, so changing the request to `application/json` will break it.
- Success is shown only when the script confirms the save. If the reply is lost, the parent sees an error; retrying does not create a second row.
- The endpoint is public, as any website form is. A hidden trap field and validation stop simple bots, not a determined spammer.
- Apps Script has daily usage quotas, and replies can take a few seconds.
- You are not notified automatically. Check the Sheet, or turn on change notifications in Google Sheets.
- The Sheet holds children's and parents' details. Share it only with people who need it, and delete data you no longer need.

## 3. Publish on GitHub Pages

1. On GitHub, under the account `ahmeoo9`, create a **public** repository named exactly `MathRise`.
2. Choose **Add file > Upload files**. Drag in the **contents** of the unzipped `MathRise-Academy` folder (if the site is already there, upload over it) (`index.html` must be at the top level of the repository). Commit.
3. Open **Settings > Pages**. Under "Build and deployment" choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and Save.
4. Wait a few minutes, then open the address above.

`.nojekyll` and `404.html` are included. Files beginning with a dot can be hidden on your computer; the site still works if `.nojekyll` is left out. If you rename the repository, change `/MathRise/` in `404.html` and the addresses near the top of `index.html`.

## 4. Change the logo, text or pictures

- Logo files are in `assets/logo/`: `mathrise-logo.png` (hero and footer), `mathrise-logo-horizontal.png` (header), `mathrise-emblem.png` (registration card), `favicon.png`, `apple-touch-icon.png`. Replace a file keeping the same name. There is no SVG logo because the original was supplied as a PNG.
- Wording is in `index.html`.
- Pictures in `assets/images/` are original vector illustrations made for this site. To use photographs, add them there and change the matching `src` in `index.html`. Use only photos you have the right to use, with consent for any student shown.

## 5. Checklist

**Tested in Chromium against a local stand-in for Google (not against Google itself)**
- [x] All registration buttons open the form; program and demo/enroll choice are preselected
- [x] Validation, Back and Continue, editing from review, Enter and Esc keys
- [x] Success only after the backend confirms; error screens for server failure and lost reply; retry without duplicates; repeated clicks send once
- [x] `Code.gs` logic run with simulated Google Sheets services
- [x] Layout at 320, 390, 768 and 1280 px

**You must do these**
- [ ] Deploy the Apps Script and set `appsScriptUrl` (registration does not work until then)
- [ ] Send a real test registration and see it in your Sheet
- [ ] Add WhatsApp number, email and community link, then try each
- [ ] Try the form in Safari on an iPhone and in Chrome on an Android phone

**Please confirm before publishing**
- [ ] Whose achievements "Intermediate State Rank 7" and "SSC Class 10 Mandal 1st Rank" are, and from which year
- [ ] That the wording about contacting families, demos, enrollment, fees and timings matches how you work
- [ ] The consent sentence on the last form step
