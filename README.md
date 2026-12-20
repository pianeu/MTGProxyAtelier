# Dr. Hummingbird's Proxy Atelier 🐦

A browser-based, unofficial MTG proxy design tool for personal, non-commercial use.

## Publish with GitHub Pages

1. Sign in to [GitHub](https://github.com/) and create a **public** repository named `dr-hummingbird-proxy-atelier` (or another name you like).
2. In the repository choose **Add file → Upload files** and upload **all four files** in this folder, including `index.html`, `app.js`, `styles.css` and `.nojekyll`. (If you cannot select the hidden `.nojekyll` file, the site should still work without it.) Keep the files at the **repository root**, not inside another folder. Commit changes.
3. Open **Settings → Pages**. Under **Build and deployment** select **Deploy from a branch**, then branch `main`, folder `/ (root)`, and **Save**.
4. When published, the URL looks like `https://YOUR-USERNAME.github.io/dr-hummingbird-proxy-atelier/`.

## Privacy and use

- Projects and artwork are stored in **your own browser** (IndexedDB/localStorage) and are not uploaded to the GitHub Pages server by the app. The Scryfall API receives card-search queries.
- Each device and browser has its own independent collection. Use **Projekt sichern** and **Projekt laden** to transfer a collection.
- Moving from the local version to the website changes the browser storage origin, so **back up your existing collection as JSON first**, then import it on the hosted page.
- Do not commit your personal artwork or saved project JSON files to your public GitHub repository unless you intentionally want them to be public.
- The tool is unofficial. MTG card information and rules text may be subject to third-party rights, and publishing a proxy creation tool publicly warrants checking relevant permissions, fan content rules and Scryfall terms.

## Development

This is a static HTML/CSS/JavaScript site. No backend or build step is required. To develop locally, open `index.html` in a browser. Keep all assets as relative paths so GitHub Pages works under any repository name.

Cards are front-side only, labelled **Proxy by Dr. Hummingbird**; A4 printable PDFs have 9 cards per page, 63 × 88 mm each. Print at actual size (100%).
