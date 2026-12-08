# NEON CITY
A modular Three.js open-world prototype.

## Run locally
```bash
npm install
npm run dev
```

## Deploy
The GitHub Actions workflow builds the Vite app and publishes it to GitHub Pages.
In repository Settings → Pages, choose **GitHub Actions** as the build and deployment source.

## Controls
- WASD: move
- Shift: sprint
- Space: jump
- E: interact / enter or leave a car
- Mouse: look around
- Esc: close panels

## Assets
The project loads sample GLB models from the Three.js examples CDN (RobotExpressive and Ferrari). The city itself is procedurally assembled in Three.js. External model downloads require an internet connection.
