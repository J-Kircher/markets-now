# Markets Now

A real-time React dashboard tracking live stock/index quotes via Finnhub API during US market hours.

## Key Features
- **Watchlist:** DIA, SPY, QQQ, FEZ, and NVDA with custom multipliers.
- **Charts & UI:** Expandable SVG session charts, price-flash indicators, and market-hours auto-polling (`9:30 AM - 4:00 PM ET`).

## Project Structure
- `src/App.js` - Main layout and state.
- `src/hooks/useMarketData.js` - Finnhub polling, market clock, and session history.
- `src/components/` - Modular UI components (`Header`, `CustomizePanel`, `TickerCard`, `IntradayChart`, `Footer`).

## Quick Setup
1. `npm install`
2. Add `REACT_APP_FINNHUB_KEY=your_key` to `.env`
3. Run `npm start` (or use `MarketsNow.bat` for a borderless Edge window).
