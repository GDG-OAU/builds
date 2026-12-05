# Link-preview images

`og.html` is the card WhatsApp, X and LinkedIn show when someone shares a link: 1200 by 630, the Builders Jam campaign look (dark grid, gradient wordmark, glowing pill), with the wave rising out of the dino ground strip.

The images in `src/` were made on white. The page strips the white in a canvas when it loads, so they sit cleanly on black. Don't edit them to fix colours; change the gain in `og.html` instead.

## Render

Needs Google Chrome. Nothing is downloaded except the Google Sans font.

```bash
scripts/render-og.sh
```

That writes the site images: `public/og-home.jpg`, `og-gallery.jpg`, `og-leaderboard.jpg`.

For one event, give the slug and the three lines of text:

```bash
scripts/render-og.sh event builders-jam "Builders" "Jam 2026" "Time to build something creative, real and bold"
```

That writes `public/og/builders-jam.jpg`. Set `"ogImagePath": "/og/builders-jam.jpg"` in the event's `content` and apply it. Event pages use it; the gallery and leaderboard keep the site images.

Look at the result before you commit it. Words longer than 9 letters get a smaller size, but a very long word can still reach the cursor.
