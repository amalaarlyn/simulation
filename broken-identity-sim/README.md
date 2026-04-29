# Broken Identity System — Simulation

A React + Vite + Tailwind + Framer Motion + Lucide-react simulation of how a
typical user's identity data leaks across three fintech apps in a single day.

## Run

```bash
cd broken-identity-sim
npm install
npm run dev
```

Then open http://localhost:5173.

## What it shows

- **Left:** a simulated phone cycling through `FastLoan` → `CryptoTrade` → `EasyBank`.
- **Right:** a hacker-style "Stolen Data Feed" terminal (matrix green / red) that ingests every leak.
- **Top:** a live "PII Leak Count" badge.
- A **Friction Meter** (App 2) that shakes and turns red as the same data is re-typed.
- A **Deepfake Injector** (App 3) that uses the selfie stolen from App 1 to bypass Video-KYC.
- An **Identity Ghosting** toast: a fraudulent credit card issued in the user's name.

## Single-file component

The whole simulation is in `src/BrokenIdentitySim.jsx` — copy-paste-ready.
