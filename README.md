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

Your work stays in your browser. Nothing is uploaded, and no account is needed.

## Getting started

```bash
npm install
npm run dev
```

Then open the address shown in the terminal (usually http://localhost:5173).

## How to use it

1. **Search.** Type the artist first, then the album, and press Search.
   Leading with the artist ("Tyler, the Creator IGOR") gives the best matches.
   Common album titles shared by many releases (like "IGOR") need the artist
   name to surface the release you actually want.
2. **Pick a release.** Results show the artist, year, format, and country so you
   can choose the exact pressing you have in mind. Deluxe, remastered, and vinyl
   editions can differ, so pick the one you want on the wall.
3. **Preview.** The poster is built right away, with colours sampled from the
   cover art.
4. **Customise.** Use the "Show on poster" switches to hide or show the track
   list, colour palette, genres, artist name, album title, or release details.
5. **Download.** Click Download PNG to save a high-resolution image, ready to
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

Album information comes from [MusicBrainz](https://musicbrainz.org) and cover art
from the [Cover Art Archive](https://coverartarchive.org).
