# KadaiKural

**One Voice. Your Entire Shop.**

KadaiKural is a multilingual (Tamil, Tanglish, English), voice-first AI business companion built for India's kirana shops, neighbourhood retailers, and small businesses.

## Features

- **Wispr Flow + Web Speech Voice Assistant**: Captures 16kHz mono 16-bit PCM WAV audio in the browser and routes it through a secure backend proxy (`/api/wispr/transcribe`) to the Wispr Flow Voice Interface API with dynamic shop `dictionary_context` (customers, products, suppliers, and Tanglish shop vocabulary). Falls back cleanly to Web Speech API and text input when `WISPR_FLOW_API_KEY` is unset.
- **Dashboard Overview**: Live counters for Today's Sales, Today's Expenses, Customer Credit, Estimated Profit, 7-day cashflow chart, and Morning/Evening Daily Intelligence.
- **Udhaar Guardian**: Customer credit & repayment ledger with dynamic balance calculation and review-before-sending reminder templates.
- **Inventory & Suppliers**: Low-stock alerts, quick stock adjustments, stock movement log, supplier dues, and reorder lists.
- **Sales, Expenses, Reminders & Insights**: Full local-first persistence (`localStorage`), filtering, search, and plain-language business insights.

## Run Locally

```bash
cp .env.example .env
# Optional: add WISPR_FLOW_API_KEY=... in .env
npm install
npm run build
npm start
```

Or for local dev with hot reload:

```bash
# Terminal 1 (API server)
npm run dev:server
# Terminal 2 (Vite frontend)
npm run dev
```

## Run with Docker

```bash
# Option 1: Docker Compose (reads WISPR_FLOW_API_KEY from .env if set)
docker compose up --build

# Option 2: Direct Docker build & run
docker build -t kadaikural .
docker run -p 3000:3000 -e WISPR_FLOW_API_KEY=your_key_here kadaikural
```

Then open http://localhost:3000
