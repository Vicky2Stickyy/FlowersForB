# Flowers for B

A little night garden. Build a 3D bouquet under a starry sky, wrap it, tie a ribbon,
write a card, and send it as a link. They open it and watch it bloom.

- **3D bouquet**: 12 procedurally built flowers (rose, peony, tulip, daisy, lavender,
  eucalyptus, ranunculus, cosmos, baby's breath, anemone, sweet pea, fern). Drag to spin
  it around, pinch to look closer, tap a bloom to move, resize or remove it.
- **Night sky**: twinkling stars, a milky-way band, shooting stars, fireflies, drifting
  mist and distant hills, with a soft glow on everything bright.
- **Wraps & ribbons**: kraft, blush tissue, linen, newsprint, plum velvet, midnight stars.
- **Cards**: to / from / message in three handwriting styles.
- **Sharing**: the whole bouquet lives in the link (`#b=…`), so there's no server or account.
- **Garden**: bouquets you save or receive stay on your phone.
- **Installable**: open it on your phone and choose "Add to Home Screen".

## Run it

```bash
npm install
npm run dev      # then open the Network URL on your phone (same Wi-Fi)
npm test
npm run build    # static site in dist/
```

## Deploy

`.github/workflows/pages.yml` publishes to GitHub Pages on every push to `main`.
Turn it on once in the repository's Settings → Pages → Source: "GitHub Actions".
