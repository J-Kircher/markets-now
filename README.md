# Markets Now

A real-time React stock and index dashboard styled after a broadcast market board. It tracks live quotes via the Finnhub API and runs in a borderless Microsoft Edge desktop window during US market hours.

## Features

- **Default Watchlist:** Tracks Dow Industrials (`DIA` with a `100x` point multiplier), S&P 500 (`SPY` with a `10x` point multiplier), Nasdaq Composite (`QQQ` with a `37x` point multiplier), Euro Stoxx 50 (`FEZ`), and NVIDIA (`NVDA`).
- **Four-Column Layout:** Displays ticker name, scaled price, percentage change, and net point or dollar change.
- **Price-Flash Animations:** Pulses soft green or red whenever a quote ticks up or down on refresh.
- **Customizable Board:** Add or remove custom symbols and select refresh intervals (`10s`, `15s`, `30s`, `1m`, or `5m`), saved automatically in `localStorage`.
- **Market-Hours Awareness:** Automatically polls during US market hours (`9:30 AM – 4:00 PM ET`, Monday–Friday) with a live 1-second countdown timer and an optional after-hours polling toggle.

## Setup & Local Development

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and add your free API key from `finnhub.io`:

   ```env
   PORT=1969
   REACT_APP_FINNHUB_KEY=your_finnhub_api_key_here
   DISABLE_ESLINT_PLUGIN=true
   ```

3. **Run in development mode:**
   ```bash
   npm start
   ```

## Production Build & Desktop Window Launcher

1. **Build the production bundle and install `http-server`:**

   ```bash
   npm run build
   npm install -g http-server
   ```

2. **Launch in a borderless Edge window (`MarketsNow.bat`):**

   ```bat
   @echo off
   cd /d "C:\Users\your-user-id\Documents\React\markets-now"

   start /min "MarketsNowServer" cmd /c "http-server build -a 127.0.0.1 -p 1969 -c-1"

   timeout /t 2 /nobreak >nul

   start /wait "" msedge --app=http://127.0.0.1:1969 --user-data-dir="%TEMP%\MarketsNowProfile" --window-size=680,620

   taskkill /FI "WINDOWTITLE eq MarketsNowServer*" /T /F >nul 2>&1
   ```

   Closing the borderless window automatically stops the background `http-server` process.
