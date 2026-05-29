# FaceClicker

A memory-matching game built with Phaser 3.80.

## How to Play

1. A body appears on screen — remember its color, shape, and face
2. After the timer runs out, a grid of bodies appears
3. Click all bodies that match the one you saw
4. Correct matches get a frown with closed eyes; wrong clicks shake red
5. Find all matches before time runs out, with fewer errors than the allowed limit

## Levels

The game has 10 levels that increase in difficulty:

- **More bodies** on screen (9 → 50)
- **More correct matches** to find (2 → 7)
- **Shorter show time** (3s → 1s)
- **Shorter select time** (10s → 4s)
- **Trickier distractors** — higher levels add near-matches that share color or shape with the target

## Running

Serve the project root with any static HTTP server (e.g. VS Code Live Server) and open `index.html` in a browser. No build step required.

## Assets

Art assets from the [Shape Characters](https://kenney.nl/assets/shape-characters) asset pack by [Kenney Assets](https://kenney.nl/), with gratitude.
