// =====================================================================
//  YOUR SETTINGS
//  This is the only file you need to edit to connect your own list.
//  Leave a setting as "" (empty quotes) and the site uses sample movies.
// =====================================================================

const CONFIG = {

  // 1) Your Google Sheet, as a CSV link.
  //    In Google Sheets: File > Share > Publish to web >
  //    pick your tab > choose "Comma-separated values (.csv)" > Publish.
  //    Paste the link it gives you between the quotes.
  //    The sheet needs a column called "Title". "Type" is optional: only MOVIE (or blank) rows are used for now.
  SHEET_CSV_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTThvPz2phk5Ibj-IkyXnZez6UT5yxUD7zdkXCYdbkgzg_kXr_F5uT9WA50Q-RdaL9ctErQtwJ-TWJw/pub?output=csv",

  // 2) Your free TMDB API key (the "API Key", not the long "Read Access Token").
  //    Get it at themoviedb.org > sign up > Settings > API.
  TMDB_API_KEY: "4e05cfe444bdc7d713b5cbf467241732",

  // Which column says you've seen something, and what it says when you have.
  //    Movies with this value are skipped. "Watched it" writes this value into the sheet.
  WATCHED_COLUMN: "Status",
  WATCHED_VALUE: "Completed",

  // 3) OPTIONAL: lets the "Watched it" button set Status to "Completed" in your sheet.
  //    Follow "Mark as watched" in README.md to make this link (it takes about 5 minutes).
  //    Leave it empty and the button only hides the movie until you reload the page.
  WATCHED_SCRIPT_URL: "",

  // 4) How chunky the pixel poster looks.
  //    Smaller number = bigger, blockier pixels. Try 40 (very chunky) to 90 (quite detailed).
  POSTER_PIXEL_WIDTH: 60,

  // 5) How many shades each color channel gets. Fewer = more "retro game" look.
  //    6 is a good starting point. Set to 0 to turn this effect off.
  COLOR_LEVELS: 6,
};
