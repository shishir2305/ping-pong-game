# Rally — Ping Pong

A lightweight, browser-based ping pong game. Play against the CPU, return the ball with keyboard or pointer controls, and be the first to score seven points.

## Features

- Player-versus-CPU gameplay with paddle and wall collisions
- Score tracking with a first-to-seven match
- Keyboard, mouse, and touch controls
- Start, pause, resume, and rematch actions
- Responsive layout and high-density canvas rendering
- No framework, package installation, or build step required

## How to play

1. Open the game and select **Let's play**.
2. Move your paddle with **↑ / ↓** or **W / S**. On touch devices, drag on the court.
3. Keep the ball in play and score seven points to win.

Press **P** or **Escape** to pause. Press **Enter** or **Space** to start or resume when the match is not running. Use **New match** or **Reset score** to begin again.

## Run locally

You can open `index.html` directly in a modern browser. To serve the files locally instead:

```bash
python3 -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).

## Deploy

This is a static site. Publish `index.html`, `style.css`, and `script.js` together to any static hosting provider. For GitHub Pages, configure the repository to deploy from the branch and folder containing `index.html`.

The page loads DM Sans and DM Mono from Google Fonts; system font fallbacks are provided if those fonts are unavailable.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure, scoreboard, court, and game controls |
| `style.css` | Visual design, responsive layout, and reduced-motion styling |
| `script.js` | Canvas rendering, game state, physics, CPU behavior, and input handling |
