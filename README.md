# Third Side

Every album has a Side A and a Side B. Third Side is the visual one.

Third Side turns any album into a print-ready poster: the cover, the track list,
the dominant colours of the artwork, the genres, and the release details, all
arranged into one clean composition you can hang on your wall.

## What it does

- Search for an album or artist and pick the exact release you want.
- Instantly preview a poster built from that release.
- Pull the dominant colours straight out of the cover art.
- Show the track list, artist, album title, genres, and release info.
- Toggle any of those sections on or off to get the look you want.
- Download the finished poster as a high-resolution PNG.

Your work stays in your browser. Nothing is uploaded. Album search uses your own
Spotify login (see below).

## Getting started

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
   and add `http://127.0.0.1:5173/` as a Redirect URI. (Spotify does not accept
   `localhost`, so always open the app via `127.0.0.1`.) While the app is in
   development mode, add your Spotify account under User Management.
2. Copy `.env.example` to `.env` and set `VITE_SPOTIFY_CLIENT_ID` to the app's
   client ID. No client secret is needed or used.
3. Run:

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:5173 and click **Connect Spotify** once.

## How to use it

1. **Connect.** Click Connect Spotify and approve the login. The session is kept
   in your browser until you disconnect.
2. **Search.** Type the artist first, then the album, and press Search.
   Leading with the artist ("Tyler, the Creator IGOR") gives the best matches.
   Common album titles shared by many releases (like "IGOR") need the artist
   name to surface the release you actually want.
3. **Pick a release.** Results show the artist, year, and release type so you
   can choose the exact pressing you have in mind. Deluxe, remastered, and vinyl
   editions can differ, so pick the one you want on the wall.
4. **Preview.** The poster is built right away, with colours sampled from the
   cover art.
5. **Customise.** Use the "Show on poster" switches to hide or show the track
   list, colour palette, genres, artist name, album title, or release details.
6. **Download.** Click Download PNG to save a high-resolution image, ready to
   print or share.

Your most recent poster and toggle settings are remembered, so refreshing the
page won't lose your work.

## Good to know

- Some releases are missing details like genres, a record label, or a total
  runtime. When information isn't available, that section is simply left off the
  poster instead of showing a blank space.
- A few covers can't be read for colour extraction. When that happens the poster
  still uses the artwork and all the other details; only the colour swatches may
  be unavailable.
- Long album and artist names are scaled automatically so they always fit.

## Credits

Album information and cover art come from the [Spotify Web API](https://developer.spotify.com/documentation/web-api).
