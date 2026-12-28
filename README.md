# Finger Snap Playground

An interactive to-do card that snaps into dust with a 3D hand, sound, and a bottom-to-top gradient mesh. Try the checkboxes and press **Snap your list** to advance to the next day.

## Run locally

Requires Node.js 18 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:5173. No build step or external API keys are needed. Sound can be muted using the top-right control. Reduced motion preferences are respected.

## Explore

- `app.js` controls the hand, sound, particles, tasks and day changes.
- `card-wave.js` captures the card and drives the Glimm mesh.
- `style.css` contains the layout and motion styles.
- `public/assets` contains the hand frames and sound.
- `public/vendor` contains Glimm and its MIT license.

For a still view of the wave, open `/?review=wave&at=0.5` on the local server. Task changes reset on refresh.

Inspired by [@Dhruxvsharma on X](https://x.com/Dhruxvsharma/status/2134709795408187891). The mesh renderer uses [Glimm](https://glimm.dev/).
