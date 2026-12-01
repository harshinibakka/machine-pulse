# Machine Pulse

Machine-downtime monitoring for small CNC and job-shop manufacturers. A clamp-on current sensor and an ESP32 show which machines are running, idle or behaving abnormally. Prototype for the Zero-to-One Venture Foundry 2026 (Track 2).

**Live demo:** https://YOUR_USERNAME.github.io/machine-pulse/

## What this prototype shows
- A simulated shop floor of 8 machines with live status and utilisation.
- Anomaly detection: each machine learns its own normal current draw (rolling mean and standard deviation). Three readings in a row beyond 3 standard deviations raise an alert. Use "Simulate a fault" to see it.
- A payback calculator for slide 4 of the brief. Replace its assumptions with figures from your interviews.

All readings are simulated. No real machine data is used yet.

## Run locally
    python -m http.server
then open http://localhost:8000

## Deploy on GitHub Pages
Settings, Pages, Source: Deploy from a branch, `main` and `/ (root)`.

## Before submitting
1. Replace `YOUR_FORM_ID` in `index.html` with your Formspree form ID (or point the form at a Google Form).
2. Replace `YOUR_USERNAME` above.
3. Screenshot the dashboard, the alert, and the schematic for slide 4.

## Structure
    index.html  style.css  app.js
    data/machines.json     machine list and typical current draw
    docs/schematic.svg     sensor wiring sketch
