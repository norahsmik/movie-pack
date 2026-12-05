# Movie Pack

Click a pack, it tears open, and out comes a pixel-art card with a random movie from your list.

## The four files

| File | What it does |
|---|---|
| `index.html` | The **structure**: what's on the page (title, pack, card, button). Like the skeleton of a house. |
| `style.css` | The **looks**: colors, pixel fonts, the pack's zigzag edges, and the animations. Like paint and furniture. |
| `app.js` | The **behavior**: loads your list, picks a movie, asks TMDB about it, draws the poster, plays the animation. Like the wiring. |
| `apps-script.gs` | A tiny helper that lives inside your Google Sheet and marks movies as watched. Optional. |
| `tmdb-logo.svg` | TMDB's official logo, shown in the footer because their terms require it. |
| `config.js` | **Your settings**: your sheet link, your TMDB key, and how chunky the pixels are. The only file you need to edit. |

## What happens when you click

1. `app.js` picks a random movie from your list (never the same one twice in a row).
2. While the pack wiggles, it asks TMDB: "find me this title". TMDB answers with the poster, year, summary and rating.
3. The poster gets drawn onto a tiny canvas, about 60 × 90 pixels. Every color is rounded to a few shades.
4. `style.css` stretches that tiny canvas to card size with `image-rendering: pixelated`, so each pixel becomes a crisp block. That's the whole pixel-art trick.
5. The pack top tears off and the card rises out. The rarity label comes from the TMDB rating: 8+ is Legendary, 7+ is Rare, everything else is Common.

## Set up your Google Sheet

Already done: your Watchlist tab's link is in `config.js`. For reference, here's what the site expects:

1. A header row with a **TITLE** column. **TYPE** is optional: `MOVIE`, `TV SERIES` and blank rows are used; games are skipped. A season at the end of a title (`Season 2`, `(Season 2)`, `S2`) is split off, so the site finds the show and shows that season's poster and summary. If a title still won't match, add a **TMDB ID** column and paste in the number from the title's TMDB web address. **STATUS** rows that say `Completed` are skipped.
   Titles like `(3.Chucky Series) Child's Play 3 (1991)` are fine: the site searches TMDB for `Child's Play 3` from 1991.
2. In Google Sheets: **File → Share → Publish to web**.
3. Pick the tab with your list, choose **Comma-separated values (.csv)**, and click **Publish**.
4. Copy the link and paste it into `config.js` as `SHEET_CSV_URL`.

Publishing makes that one tab readable by anyone who has the link, so keep only the list on that tab.

## Get a free TMDB key

1. Sign up at [themoviedb.org](https://www.themoviedb.org/signup) and confirm your email.
2. Go to **Settings → API** ([direct link](https://www.themoviedb.org/settings/api)) and request a key. Choose "Developer", say it's a personal, non-commercial project, and fill in the short form.
3. Copy the **API Key** (the shorter one, not the long "Read Access Token") into `config.js` as `TMDB_API_KEY`.

Heads-up: on a public site, anyone can see this key by viewing the page's code. For a free TMDB key on a fun personal site that's normal and fine. Just don't reuse that trick for keys that cost money.

## Mark as watched

When a card is showing, the **Watched it** button sets that movie's STATUS to `Completed` in your sheet, so it never comes up again. A website can't edit a Google Sheet on its own, so a small script inside the sheet does the editing. Setting it up takes about 5 minutes:

1. Open your sheet and go to **Extensions → Apps Script**.
2. Delete the code that's there, paste in everything from `apps-script.gs`, and click the save icon.
3. Click **Deploy → New deployment**. Click the gear next to "Select type" and choose **Web app**.
4. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Click **Deploy**.
5. Google asks you to authorize. Pick your account. If you see "Google hasn't verified this app", click **Advanced → Go to (your project)** — it's your own script, so that's expected. Allow it.
6. Copy the **Web app URL** (ends in `/exec`) into `config.js` as `WATCHED_SCRIPT_URL`.

Good to know:
- "Anyone" means anyone who finds that `/exec` link could mark a movie as watched. All it can ever do is write "Completed" in STATUS, so the worst case is a movie disappears from the picker.
- The published CSV can take about 5 minutes to catch up. The site hides the movie right away, but if you reload immediately it might show up once more.
- If you change `apps-script.gs` later, use **Deploy → Manage deployments → edit (pencil) → Version: New version**, or your change won't go live.

Without `WATCHED_SCRIPT_URL`, the button still works but only hides the movie until you reload the page.

## Try it on your computer

Double-clicking `index.html` may block the sheet download. Instead, open the folder in VS Code and use the free **Live Server** extension ("Go Live" button), or run `python3 -m http.server` in the folder and visit `http://localhost:8000`.

## Put it online with GitHub Pages

1. Make a free GitHub account and a new **public** repository, e.g. `movie-pack`.
2. Click **Add file → Upload files** and drag in all four files.
3. Go to **Settings → Pages**, set Source to **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
4. After a minute your site is at `https://YOUR-USERNAME.github.io/movie-pack/`.

## Easy things to tweak first

- **Pixel chunkiness:** change `POSTER_PIXEL_WIDTH` in `config.js` (40 = very blocky, 90 = more detail).
- **Retro colors:** change `COLOR_LEVELS` (3 = wild, 8 = subtle, 0 = off).
- **Colors of everything:** the variables at the top of `style.css` (`--yellow`, `--cobalt`, `--red`, `--teal`...).
- **Wiggle time:** `wait(1200)` in `app.js` is 1.2 seconds.
- **Rarity rules:** the `fillCard` function in `app.js`.
