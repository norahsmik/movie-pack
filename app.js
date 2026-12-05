// =====================================================================
//  APP.JS — the logic.
//  Reading order: the page loads -> we load the movie list ->
//  you click the button -> pick a random movie -> look it up on TMDB ->
//  play the pack animation -> show the card.
// =====================================================================


// ---------- 1. Sample movies (used until you add your own sheet) ----------
// Each movie is an "object": a bundle of named values inside { }.
// These already include a summary and rating, so the demo works with no TMDB key.
const SAMPLE_MOVIES = [
  { title: "Spirited Away", year: "2001", rating: 8.5, colors: ["#e86a4c", "#2b5d7d", "#f5d36b"],
    summary: "A 10-year-old girl wanders into a world of spirits and takes a job at a bathhouse for gods to save her parents, who have been turned into pigs." },
  { title: "Back to the Future", year: "1985", rating: 8.3, colors: ["#f08a24", "#2a1a4a", "#59d0ff"],
    summary: "A teenager is accidentally sent 30 years into the past in a time-traveling car and has to make sure his parents still fall in love." },
  { title: "Jurassic Park", year: "1993", rating: 7.9, colors: ["#2f6b3a", "#0f2a1a", "#f2c14e"],
    summary: "A billionaire opens a theme park full of cloned dinosaurs. Then the power goes out during a storm." },
  { title: "The Grand Budapest Hotel", year: "2014", rating: 8.0, colors: ["#f29bb6", "#7a2f5b", "#fbe3c4"],
    summary: "The legendary concierge of a fancy mountain hotel and his young lobby boy are caught up in the theft of a priceless painting." },
  { title: "Paddington 2", year: "2017", rating: 7.6, colors: ["#3c6fb5", "#c8352f", "#f6d36a"],
    summary: "A polite bear from Peru is wrongly sent to prison while trying to buy the perfect birthday present for his aunt." },
  { title: "Mad Max: Fury Road", year: "2015", rating: 7.6, colors: ["#f08a2e", "#7a2c14", "#f9d9a0"],
    summary: "In a desert wasteland, a drifter and a rebel driver flee a warlord across the sand in a huge armored truck." },
  { title: "Arrival", year: "2016", rating: 7.6, colors: ["#8fa6b2", "#2c3a44", "#e8eef0"],
    summary: "When mysterious spaceships land around the world, a language expert is asked to figure out how to talk to the visitors." },
  { title: "Toy Story", year: "1995", rating: 8.0, colors: ["#6fb7ef", "#2f5fa8", "#f7e27a"],
    summary: "A pull-string cowboy doll feels threatened when a flashy new space ranger toy becomes his kid's favorite." },
  { title: "Everything Everywhere All at Once", year: "2022", rating: 7.8, colors: ["#7b3fd1", "#1b1030", "#ff7eb6"],
    summary: "A tired laundromat owner discovers she can borrow skills from versions of herself in other universes, just in time to save all of them." },
  { title: "The Princess Bride", year: "1987", rating: 7.7, colors: ["#4f8a5b", "#2b2140", "#f4d7a1"],
    summary: "A farmhand turned pirate sets out to rescue his true love from an evil prince, with help from a swordsman and a giant." },
  { title: "Kiki's Delivery Service", year: "1989", rating: 7.8, colors: ["#5fa8d8", "#c84a3a", "#fbe6b0"],
    summary: "A young witch moves to a seaside town on her own and starts a flying delivery business with her talking black cat." },
  { title: "Knives Out", year: "2019", rating: 7.8, colors: ["#8a3b2a", "#1f1a17", "#e9c27a"],
    summary: "A famous mystery novelist dies after his birthday party, and a quirky detective is sure someone in his greedy family did it." },
];


// ---------- 2. Grab the parts of the page we need to change ----------
// document.getElementById finds the element with that id="" in index.html.
const stage = document.getElementById("stage");
const button = document.getElementById("open-button");
const watchedButton = document.getElementById("watched-button");
const statusLine = document.getElementById("status");
const cards = document.getElementById("cards");
const cardTitle = document.getElementById("card-title");
const cardYear = document.getElementById("card-year");
const cardSummary = document.getElementById("card-summary");
const infoTitle = document.getElementById("info-title");
const infoRating = document.getElementById("info-rating");
const cardNumber = document.getElementById("card-number");
const cardKana = document.getElementById("card-kana");
const cardGenre = document.getElementById("card-genre");
const cardRarity = document.getElementById("card-rarity");
const posterCanvas = document.getElementById("card-poster");

// Some values the app remembers while it runs ("state").
let movies = [];          // the list we pick from
let lastPick = null;      // so we don't get the same movie twice in a row
let packIsOpen = false;   // is a card currently showing?
let busy = false;         // true while the animation is playing


// ---------- 3. Load the movie list ----------
// "async" means this function can wait for things (like downloads) with "await".
async function loadMovies() {
  // No sheet link yet? Use the samples.
  if (!CONFIG.SHEET_CSV_URL) {
    movies = [...SAMPLE_MOVIES];   // [...x] makes a copy
    return;
  }

  statusLine.textContent = "Loading your list...";
  const response = await fetch(CONFIG.SHEET_CSV_URL);   // download the sheet as text
  if (!response.ok) throw new Error("sheet");
  const text = await response.text();
  const rows = parseCSV(text);                          // turn the text into rows and columns

  // The first row holds the column names, e.g. ["Title", "Year", "Type"]
  const headers = rows[0].map(h => h.trim().toLowerCase());
  const titleCol = headers.indexOf("title") >= 0 ? headers.indexOf("title") : 0;  // fall back to first column
  const yearCol = headers.indexOf("year");
  const typeCol = headers.indexOf("type");
  const watchedCol = headers.indexOf(CONFIG.WATCHED_COLUMN.toLowerCase());
  const idCol = headers.indexOf("tmdb id");             // optional: a column you can add for titles that won't match

  movies = rows.slice(1)                                // skip the header row
    .map(row => {
      const type = typeCol >= 0 ? (row[typeCol] || "").trim().toLowerCase() : "";
      // cleanTitle gives back { title, year, sheetTitle, isTV, season }; "..." copies those in here
      return {
        ...cleanTitle((row[titleCol] || "").trim(), yearCol >= 0 ? (row[yearCol] || "").trim() : "", isTVType(type)),
        type,
        tmdbId: idCol >= 0 ? (row[idCol] || "").trim() : "",
        watched: watchedCol >= 0 ? (row[watchedCol] || "").trim().toLowerCase() : "",
      };
    })
    .filter(m => m.sheetTitle !== "")                   // drop empty rows
    .filter(m => m.type === "" || m.type === "movie" || m.type === "film" || isTVType(m.type))  // movies and TV, not games
    .filter(m => !isWatched(m.watched));                // skip things you've already seen

  if (movies.length === 0) throw new Error("empty");
  statusLine.textContent = "";
}

// Does this Status cell mean "seen it"? (Compared in lowercase, so "COMPLETED" counts too.)
function isWatched(value) {
  return value === CONFIG.WATCHED_VALUE.toLowerCase();
}

// Is this TYPE cell a TV show? ("TV SERIES", "TV", "Series", "Show"...)
function isTVType(type) {
  return /\b(tv|series|show)\b/.test(type);
}

// Your sheet has titles like "(3.Chucky Series) Child's Play 3 (1991)" or "The Last of Us Season 2".
// TMDB searches work best with just "Child's Play 3" or "The Last of Us", so we tidy the title up:
//   - a season at the end ("Season 2", "S2", "(Season 2)") is split off and remembered
//   - a 4-digit year in brackets at the end becomes the year
//   - other brackets at the start or end are removed
// We keep the original as sheetTitle, so "Watched it" can find the right row later.
function cleanTitle(sheetTitle, year, isTV) {
  let title = sheetTitle;
  let season = null;

  // Look for a season number at the end. "Season" can also be written out as a word ("Season Two").
  // For rows marked TV we also accept the short forms "S2" and "Series 2".
  const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const seasonPattern = isTV
    ? /[\s,:(-]*\b(?:season|series|s)\s*(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\)?\s*$/i
    : /[\s,:(-]*\bseason\s*(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\)?\s*$/i;
  const seasonMatch = title.match(seasonPattern);
  if (seasonMatch) {
    const n = seasonMatch[1].toLowerCase();
    season = words[n] || parseInt(n, 10);
    title = title.slice(0, seasonMatch.index);      // keep everything before "Season 2"
    isTV = true;                                     // a title with a season is a show, even if TYPE is blank
  }

  const yearMatch = title.match(/\((\d{4})\)\s*$/);   // "(1991)" at the very end
  if (yearMatch && !year) year = yearMatch[1];
  title = title
    .replace(/^\([^)]*\)\s*/, "")          // remove "(...)" at the start
    .replace(/\s*\([^)]*\)\s*$/, "")      // remove "(...)" at the end
    .trim();
  return { title: title || sheetTitle, year, sheetTitle, isTV: !!isTV, season };
}

// A small CSV reader. CSV = "comma-separated values": one line per row, commas between cells.
// The tricky part: a cell can contain a comma if it's wrapped in "quotes".
function parseCSV(text) {
  const rows = [];
  let row = [], cell = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }   // "" inside quotes = one "
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}


// ---------- 4. Pick a random movie ----------
function pickRandomMovie() {
  let pick;
  do {
    // Math.random() gives a number from 0 to 0.999...; times the list length, rounded down = a position in the list
    pick = movies[Math.floor(Math.random() * movies.length)];
  } while (movies.length > 1 && pick === lastPick);   // try again if it's a repeat
  lastPick = pick;
  return pick;
}


// ---------- 5. Look it up on TMDB ----------
// Returns { title, year, summary, rating, posterUrl }.
const TMDB = "https://api.themoviedb.org/3";
const POSTER_START = "https://image.tmdb.org/t/p/w185";   // w185 = 185px wide, plenty for pixel art

// Ask TMDB for something and return its answer as an object.
// "path" is the part after /3, like "/search/movie". "params" are extra settings like { query: "Alien" }.
async function askTMDB(path, params = {}) {
  const query = new URLSearchParams({ api_key: CONFIG.TMDB_API_KEY, ...params });   // builds "?api_key=...&query=..."
  const response = await fetch(TMDB + path + "?" + query);
  if (!response.ok) throw new Error("tmdb");
  return response.json();                         // TMDB answers in JSON, a format JavaScript reads directly
}

// Search for a title. If nothing comes back, try again with a shorter title:
// first without anything after a colon ("Leprechaun 4: In Space" -> "Leprechaun 4"),
// then without the year. Returns the best match, or undefined.
async function searchTMDB(kind, title, year) {
  const yearKey = kind === "tv" ? "first_air_date_year" : "year";
  const attempts = [[title, year]];
  if (title.includes(":")) attempts.push([title.split(":")[0].trim(), year]);
  if (year) attempts.push([title, ""]);
  for (const [query, y] of attempts) {
    const params = { query };
    if (y) params[yearKey] = y;
    const data = await askTMDB("/search/" + kind, params);
    if (data.results.length > 0) return data.results[0];   // the best match is first
  }
}

async function getMovieDetails(movie) {
  // Sample movies already have everything, and without a key we can't ask TMDB.
  if (!CONFIG.TMDB_API_KEY) {
    return { title: movie.title, year: movie.year, summary: movie.summary || "No summary yet. Add a TMDB key in config.js to fetch one.", rating: movie.rating || 0, posterUrl: null };
  }
  const details = movie.isTV ? await getShowDetails(movie) : await getFilmDetails(movie);
  details.isTV = movie.isTV;                     // so the card can say テレビ (TV) instead of ムービー (movie)
  return details;
}

async function getFilmDetails(movie) {
  // A "TMDB ID" in the sheet skips the search and goes straight to that movie
  const found = movie.tmdbId ? await askTMDB("/movie/" + movie.tmdbId) : await searchTMDB("movie", movie.title, movie.year);
  if (!found) return notFound(movie);
  return {
    title: found.title,
    year: (found.release_date || "").slice(0, 4),  // "1993-06-11" -> "1993"
    summary: found.overview || "No summary on TMDB.",
    rating: found.vote_average || 0,
    // TMDB gives only the end of the image address; we add the start.
    posterUrl: found.poster_path ? POSTER_START + found.poster_path : null,
    genre: await firstGenre("movie", found),
  };
}

async function getShowDetails(movie) {
  const show = movie.tmdbId ? await askTMDB("/tv/" + movie.tmdbId) : await searchTMDB("tv", movie.title, movie.year);
  if (!show) return notFound(movie);

  // Start with the show's own info...
  const details = {
    title: show.name,                               // TV shows have "name" where movies have "title"
    year: (show.first_air_date || "").slice(0, 4),
    summary: show.overview || "No summary on TMDB.",
    rating: show.vote_average || 0,
    posterUrl: show.poster_path ? POSTER_START + show.poster_path : null,
    genre: await firstGenre("tv", show),
  };

  // ...then, if the sheet named a season, swap in that season's poster, year and summary where TMDB has them.
  if (movie.season) {
    details.title = show.name + ": Season " + movie.season;
    try {
      const season = await askTMDB("/tv/" + show.id + "/season/" + movie.season);
      if (season.air_date) details.year = season.air_date.slice(0, 4);
      if (season.overview) details.summary = season.overview;
      if (season.vote_average) details.rating = season.vote_average;
      if (season.poster_path) details.posterUrl = POSTER_START + season.poster_path;
    } catch (e) {
      // That season isn't on TMDB (yet). Keep the show's info.
    }
  }
  return details;
}

// TMDB search results list genres as numbers (27 = Horror). TMDB has a list that turns numbers into names.
// We download each list once and keep it in "genreLists", so later cards don't have to ask again.
const genreLists = {};
async function firstGenre(kind, found) {
  if (found.genres) return found.genres[0]?.name;            // lookups by TMDB ID already include names
  const id = (found.genre_ids || [])[0];                      // the first genre TMDB lists
  if (id === undefined) return undefined;
  if (!genreLists[kind]) genreLists[kind] = (await askTMDB("/genre/" + kind + "/list")).genres;
  return genreLists[kind].find(g => g.id === id)?.name;      // "?." means "if it exists"
}

function notFound(movie) {
  return { title: movie.title, year: movie.year, summary: "Couldn't find this one on TMDB. Check the spelling in your sheet, or add its number in a TMDB ID column.", rating: 0, posterUrl: null };
}


// ---------- 6. Draw the pixel poster ----------
// The trick: draw the poster onto a TINY canvas (about 60 x 90 pixels).
// CSS then stretches the canvas to card size without smoothing, so each pixel becomes a big block.
function setupCanvas() {
  const w = CONFIG.POSTER_PIXEL_WIDTH || 60;
  posterCanvas.width = w;
  posterCanvas.height = Math.round(w * 1.5);     // posters are 2:3
  return posterCanvas.getContext("2d");
}

function drawRealPoster(url) {
  // A Promise is a "wait for this to finish" object. We finish when the image has loaded.
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";   // ask TMDB for permission to edit the pixels (needed for the color step)
    img.onload = () => {
      const ctx = setupCanvas();
      ctx.imageSmoothingEnabled = true;   // smooth while SHRINKING gives nicer average colors
      ctx.drawImage(img, 0, 0, posterCanvas.width, posterCanvas.height);
      reduceColors(ctx);
      resolve();
    };
    img.onerror = reject;
    img.src = url;
  });
}

// Round every color to a few shades, like an old game console's limited palette.
function reduceColors(ctx) {
  const levels = CONFIG.COLOR_LEVELS;
  if (!levels) return;
  try {
    const image = ctx.getImageData(0, 0, posterCanvas.width, posterCanvas.height);
    const px = image.data;            // a long list: red, green, blue, alpha, red, green, ...
    const step = 255 / (levels - 1);
    for (let i = 0; i < px.length; i += 4) {
      px[i]     = Math.round(px[i] / step) * step;       // red
      px[i + 1] = Math.round(px[i + 1] / step) * step;   // green
      px[i + 2] = Math.round(px[i + 2] / step) * step;   // blue
    }
    ctx.putImageData(image, 0, 0);
  } catch (e) {
    // If the browser won't let us read the pixels, the poster is still pixelated, just with full color.
  }
}

// When there's no real poster (demo mode, or TMDB has none), draw a little pixel landscape instead.
// It's built from the movie's title, so the same movie always gets the same picture.
function drawMadeUpPoster(movie) {
  const ctx = setupCanvas();
  const w = posterCanvas.width, h = posterCanvas.height;
  const [main, dark, light] = movie.colors || ["#e2434b", "#22102f", "#f6c444"];

  // A "seeded" random number generator: same title -> same numbers every time.
  let seed = [...movie.title].reduce((sum, ch) => sum + ch.charCodeAt(0) * 31, 7);
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Sky: horizontal bands from dark at the top to the main color
  for (let y = 0; y < h * 0.7; y++) {
    ctx.fillStyle = y < h * 0.25 ? dark : y < h * 0.5 ? mix(dark, main, 0.5) : main;
    ctx.fillRect(0, y, w, 1);
  }
  // Stars
  ctx.fillStyle = light;
  for (let i = 0; i < 14; i++) ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h * 0.3), 1, 1);
  // Big sun or moon
  const r = Math.floor(w * (0.14 + rand() * 0.08));
  const cx = Math.floor(w * (0.25 + rand() * 0.5)), cy = Math.floor(h * (0.3 + rand() * 0.15));
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) ctx.fillRect(cx + x, cy + y, 1, 1);
  // Two rows of hills, the far one lighter
  drawHills(ctx, w, h, h * 0.55, mix(dark, main, 0.3), rand);
  drawHills(ctx, w, h, h * 0.68, dark, rand);
  // A frame line like a real poster border
  ctx.fillStyle = light;
  ctx.fillRect(0, h - 12, w, 1);
}

function drawHills(ctx, w, h, baseY, color, rand) {
  ctx.fillStyle = color;
  let y = baseY;
  for (let x = 0; x < w; x++) {
    y += Math.round((rand() - 0.5) * 3);             // wander up or down a little
    y = Math.max(baseY - 10, Math.min(baseY + 6, y));
    ctx.fillRect(x, Math.floor(y), 1, h - Math.floor(y));
  }
}

// Blend two hex colors, e.g. mix("#000000", "#ffffff", 0.5) = grey
function mix(a, b, t) {
  const n = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const [r1, g1, b1] = n(a), [r2, g2, b2] = n(b);
  return `rgb(${r1 + (r2 - r1) * t}, ${g1 + (g2 - g1) * t}, ${b1 + (b2 - b1) * t})`;
}


// ---------- 7. Fill in the card ----------
function fillCard(details) {
  // textContent puts plain text on the page (safe: it never runs as code)
  cardTitle.textContent = details.title;
  cardYear.textContent = details.year;
  cardSummary.textContent = details.summary;
  cardSummary.scrollTop = 0;                     // start a long summary from the top
  infoTitle.textContent = details.title;
  // toFixed(1) rounds to one decimal: 7.634 -> "7.6"
  infoRating.textContent = details.rating ? "★ " + details.rating.toFixed(1) : "★ ?";

  // Rarity just for fun, based on the TMDB rating out of 10
  let rarity = "COMMON", cls = "";
  if (details.rating >= 8) { rarity = "LEGENDARY"; cls = "legendary"; }
  else if (details.rating >= 7) { rarity = "RARE"; cls = "rare"; }
  cardRarity.textContent = rarity;
  cardRarity.className = "bar-tag " + cls;
  cardKana.textContent = details.isTV ? "テレビ" : "ムービー";
  cardGenre.textContent = details.genre || "Story";     // no genre on TMDB? fall back to "Story"

  // Turn the title into a number, so each movie always gets the same color and card number
  const titleNumber = [...details.title].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

  // Art panel color: one of four, picked by the title number. "%" gives the remainder after dividing.
  const panelColors = ["#2448b5", "#e2401f", "#19b2ad", "#f6b417"];   // cobalt, red, turquoise, yellow
  cards.style.setProperty("--panel", panelColors[titleNumber % panelColors.length]);

  // A collector's number like "No.042". padStart adds zeros in front until it's 3 digits long.
  cardNumber.textContent = "No." + String((titleNumber % 999) + 1).padStart(3, "0");
}


// ---------- 8. "Watched it" button ----------
// The movie currently on the card
let currentMovie = null;

async function onWatchedClick() {
  const movie = currentMovie;
  if (!movie) return;
  watchedButton.disabled = true;

  // Take it out of today's list right away, so it can't come up again
  movies = movies.filter(m => m !== movie);

  if (!CONFIG.WATCHED_SCRIPT_URL) {
    statusLine.textContent = `"${movie.title}" is hidden until you reload. Add WATCHED_SCRIPT_URL in config.js to save it to your sheet.`;
    watchedButton.hidden = true;
    return;
  }

  statusLine.textContent = "Saving to your sheet...";
  try {
    // Send the title to your Apps Script, which ticks the Watched cell for that row.
    // "text/plain" keeps the request simple, which Google's servers accept from any website.
    const response = await fetch(CONFIG.WATCHED_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ title: movie.sheetTitle || movie.title }),
    });
    const result = await response.json();   // the script answers e.g. { ok: true } or { ok: false, error: "..." }
    if (!result.ok) throw new Error(result.error);
    statusLine.textContent = `Marked "${movie.title}" as watched.`;
    watchedButton.hidden = true;
  } catch (error) {
    movies.push(movie);                     // put it back, since saving failed
    statusLine.textContent = "Couldn't save to your sheet. " + (error.message || "Check WATCHED_SCRIPT_URL in config.js.");
    watchedButton.disabled = false;
  }
}

// ---------- 9. What happens when you click the open button ----------
// A helper that just waits a number of milliseconds (1000 ms = 1 second)
const wait = ms => new Promise(done => setTimeout(done, ms));

async function onButtonClick() {
  if (busy) return;   // ignore extra clicks during the animation

  // If a card is showing, put a fresh pack back first
  if (packIsOpen) {
    stage.classList.remove("is-open");
    cards.hidden = true;
    watchedButton.hidden = true;
    statusLine.textContent = "";
    packIsOpen = false;
    button.textContent = "OPEN A PACK";
    return;
  }

  busy = true;
  button.disabled = true;
  statusLine.textContent = "";
  stage.classList.add("is-shaking");   // start the wiggle

  // Watched everything? Nothing left to pick.
  if (movies.length === 0) {
    stage.classList.remove("is-shaking");
    statusLine.textContent = "You've watched everything on your list! Time to add more.";
    busy = false;
    button.disabled = false;
    return;
  }

  const movie = pickRandomMovie();
  try {
    // Do two things at the same time: look up the movie AND let the pack wiggle for at least 1.2 seconds
    const [details] = await Promise.all([getMovieDetails(movie), wait(1200)]);
    fillCard(details);

    // Draw the poster: the real one if we have it, otherwise the made-up landscape
    if (details.posterUrl) {
      await drawRealPoster(details.posterUrl).catch(() => drawMadeUpPoster(movie));
    } else {
      drawMadeUpPoster(movie);
    }

    // Open! Swap the wiggle for the "open" class, which tears the pack and raises the card
    stage.classList.remove("is-shaking");
    cards.hidden = false;
    stage.classList.add("is-open");
    packIsOpen = true;
    button.textContent = "NEW PACK";
    currentMovie = movie;
    watchedButton.hidden = false;
    watchedButton.disabled = false;
  } catch (error) {
    stage.classList.remove("is-shaking");
    statusLine.textContent = "Couldn't reach TMDB. Check your key in config.js and your internet connection.";
  }

  busy = false;
  button.disabled = false;
}


// ---------- 10. Start everything ----------
// Clicking the pack works too, not just the button
button.addEventListener("click", onButtonClick);
watchedButton.addEventListener("click", onWatchedClick);
stage.addEventListener("click", () => { if (!packIsOpen) onButtonClick(); });

loadMovies().catch(() => {
  // If the sheet fails, fall back to samples so the site still works
  movies = [...SAMPLE_MOVIES];   // [...x] makes a copy
  statusLine.textContent = "Couldn't load your Google Sheet, so here are sample movies. Check the link in config.js.";
});
