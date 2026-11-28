# Markets Now

A real-time React stock and index dashboard tracking live quotes via Finnhub API in a borderless Microsoft Edge window during US market hours.

## Key Features
- **Default Watchlist:** DIA (`100x` multiplier), SPY (`10x` multiplier), QQQ (`37x` multiplier), FEZ, and NVDA.
- **Layout & Animations:** Four-column display with price-flash green/red updates and customizable watchlists/refresh intervals.
- **Market-Hours Awareness:** Auto-polls US market hours (`9:30 AM - 4:00 PM ET`, Mon–Fri) with a live 1-second countdown and after-hours toggle.

## Quick Setup
1. **Install dependencies:** `npm install`
2. **Configure `.env`:** Add your `finnhub.io` API key (`REACT_APP_FINNHUB_KEY=your_key`)
3. **Run dev mode:** `npm start`
4. **Build & Launch:** Run `npm run build`, install `http-server`, and use the included **`MarketsNow.bat`** script to launch a borderless Edge window on port `1969`.
