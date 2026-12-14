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
- **Sharing**: short links (`#s=Ab3dE9xQ`) via a tiny Cloudflare Worker. If it can't be reached,
  sharing falls back to a long link that carries the whole bouquet (`#b=…`), and those always work.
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

## Short links (Cloudflare Worker)

`worker/index.js` is a ~70-line Worker backed by Workers KV, deployed as `flowersforb-links`
at `https://flowersforb-links.flowersforb.workers.dev` with the KV namespace `flowersforb-bouquets`
bound as `BOUQUETS`.

- `POST /b {"data": "<code>"}` → `{"id": "Ab3dE9xQ"}` (only from the site's own origin; ids come
  from a hash of the bouquet, so the same bouquet always gets the same link)
- `GET /b/<id>` → `{"data": "<code>"}`

To redeploy after editing it, upload `worker/index.js` again in the Cloudflare dashboard
(Workers & Pages → flowersforb-links → Edit code), or with the API using an account token
that has *Workers Scripts: Edit*.
