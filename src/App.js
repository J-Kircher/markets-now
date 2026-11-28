import React, { useState, useEffect, useCallback } from "react";
import "./App.css";

const DEFAULT_TICKERS = [
  { symbol: "DIA", label: "DOW INDUSTRIALS (ETF)", multiplier: 100 },
  { symbol: "SPY", label: "S&P 500 (ETF)", multiplier: 10 },
  { symbol: "QQQ", label: "NASDAQ COMP (QQQ x37)", multiplier: 37 },
  { symbol: "FEZ", label: "EURO STOXX 50 (ETF)" },
  { symbol: "NVDA", label: "NVIDIA" },
];

const INTERVAL_OPTIONS = [
  { label: "10 seconds", value: 10 },
  { label: "15 seconds", value: 15 },
  { label: "30 seconds", value: 30 },
  { label: "1 minute", value: 60 },
  { label: "5 minutes", value: 300 },
];

const API_KEY = (process.env.REACT_APP_FINNHUB_KEY || "").trim();

export default function App() {
  const [tickers, setTickers] = useState(() => {
    const saved = localStorage.getItem("markets_now_tickers");
    return saved ? JSON.parse(saved) : DEFAULT_TICKERS;
  });

  const [pollInterval, setPollInterval] = useState(() => {
    const savedInterval = localStorage.getItem("markets_now_interval");
    return savedInterval ? Number(savedInterval) : 30;
  });

  const [quotes, setQuotes] = useState({});
  const [flashes, setFlashes] = useState({});
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isMarketOpen, setIsMarketOpen] = useState(true);
  const [forcePoll, setForcePoll] = useState(false);
  const [secondsUntilNext, setSecondsUntilNext] = useState(pollInterval);
  const [isEditing, setIsEditing] = useState(false);
  const [newSymbol, setNewSymbol] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    localStorage.setItem("markets_now_tickers", JSON.stringify(tickers));
  }, [tickers]);

  useEffect(() => {
    localStorage.setItem("markets_now_interval", String(pollInterval));
    setSecondsUntilNext(pollInterval);
  }, [pollInterval]);

  const checkMarketStatus = () => {
    const now = new Date();
    const etTime = new Date(
      now.toLocaleString("en-US", { timeZone: "America/New_York" }),
    );
    const day = etTime.getDay();
    const minutesOfDay = etTime.getHours() * 60 + etTime.getMinutes();
    return day >= 1 && day <= 5 && minutesOfDay >= 570 && minutesOfDay < 960;
  };

  const fetchQuotes = useCallback(
    async (ignoreMarketClosed = false) => {
      const open = checkMarketStatus();
      setIsMarketOpen(open);
      if (!open && !forcePoll && !ignoreMarketClosed) return;

      if (!API_KEY) {
        setErrorMsg("Missing REACT_APP_FINNHUB_KEY in .env file.");
        return;
      }

      try {
        const results = await Promise.all(
          tickers.map(async (item) => {
            const url =
              "https://finnhub.io/api/v1/quote?symbol=" +
              encodeURIComponent(item.symbol.toUpperCase()) +
              "&token=" +
              (API_KEY || "").trim();
            const res = await fetch(url);
            if (!res.ok) throw new Error("HTTP " + res.status);
            const data = await res.json();
            return { symbol: item.symbol, data };
          }),
        );

        const updatedQuotes = {};
        results.forEach(({ symbol, data }) => {
          if (data && typeof data.c === "number" && data.c > 0) {
            updatedQuotes[symbol] = {
              price: data.c,
              changeAmount: data.d ?? 0,
              changePercent: data.dp ?? 0,
            };
          }
        });

        setQuotes((prev) => {
          const newFlashes = {};
          Object.keys(updatedQuotes).forEach((sym) => {
            if (prev[sym] && updatedQuotes[sym].price !== prev[sym].price) {
              newFlashes[sym] =
                updatedQuotes[sym].price > prev[sym].price ? "up" : "down";
            }
          });
          if (Object.keys(newFlashes).length > 0) {
            setFlashes(newFlashes);
            setTimeout(() => setFlashes({}), 1000);
          }
          return { ...prev, ...updatedQuotes };
        });

        setLastUpdated(new Date());
        setErrorMsg("");
      } catch (err) {
        setErrorMsg("Fetch failed: " + err.message);
      }
    },
    [tickers, forcePoll],
  );
  useEffect(() => {
    fetchQuotes(true);
    setSecondsUntilNext(pollInterval);
  }, [fetchQuotes, pollInterval]);

  useEffect(() => {
    const timer = setInterval(() => {
      const open = checkMarketStatus();
      setIsMarketOpen(open);
      if (!open && !forcePoll) {
        setSecondsUntilNext(pollInterval);
        return;
      }
      setSecondsUntilNext((prev) => {
        if (prev <= 1) {
          fetchQuotes(false);
          return pollInterval;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [fetchQuotes, forcePoll, pollInterval]);

  const handleAddTicker = (e) => {
    e.preventDefault();
    const cleanSymbol = newSymbol.trim().toUpperCase();
    if (!cleanSymbol) return;
    if (tickers.some((t) => t.symbol === cleanSymbol)) {
      setErrorMsg(cleanSymbol + " is already on the board.");
      return;
    }
    setTickers([
      ...tickers,
      {
        symbol: cleanSymbol,
        label: newLabel.trim().toUpperCase() || cleanSymbol,
      },
    ]);
    setNewSymbol("");
    setNewLabel("");
    setErrorMsg("");
  };

  const handleRemoveTicker = (symbolToRemove) => {
    setTickers(tickers.filter((t) => t.symbol !== symbolToRemove));
  };

  const handleReset = () => {
    setTickers(DEFAULT_TICKERS);
    setPollInterval(30);
  };

  const displayDate = (lastUpdated || new Date()).toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "2-digit",
  });

  const dotClass = isMarketOpen
    ? "status-dot active"
    : forcePoll
      ? "status-dot active"
      : "status-dot closed";
  let statusLabel = "MARKETS CLOSED (PAUSED)";
  if (isMarketOpen)
    statusLabel = "MARKET OPEN - LIVE (" + secondsUntilNext + "s)";
  else if (forcePoll)
    statusLabel = "AFTER-HOURS POLLING (" + secondsUntilNext + "s)";

  return (
    <div className="markets-board">
      <header className="markets-header">
        <div>
          <div className="date-banner">
            <span className="date-text">{displayDate}</span>
          </div>
          <h1 className="board-title">MARKETS NOW</h1>
        </div>
        <button
          className="edit-toggle-btn"
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? "Done" : "Customize"}
        </button>
      </header>

      {errorMsg && <div className="error-banner">{errorMsg}</div>}

      {isEditing && (
        <div className="customize-panel">
          <form onSubmit={handleAddTicker} className="add-ticker-form">
            <input
              type="text"
              placeholder="Symbol (e.g., AAPL)"
              value={newSymbol}
              onChange={(e) => setNewSymbol(e.target.value)}
              maxLength={10}
              required
            />
            <input
              type="text"
              placeholder="Display Name (optional)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              maxLength={28}
            />
            <button type="submit">Add</button>
            <button type="button" className="reset-btn" onClick={handleReset}>
              Reset Default
            </button>
          </form>
          <div className="interval-row">
            <label htmlFor="interval-select">Refresh Interval:</label>
            <select
              id="interval-select"
              value={pollInterval}
              onChange={(e) => setPollInterval(Number(e.target.value))}
            >
              {INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="cards-container">
        {tickers.map((item) => {
          const quote = quotes[item.symbol];
          const mult = item.multiplier || 1;
          const isPositive = quote ? quote.changePercent >= 0 : true;
          const scaledPrice = quote ? quote.price * mult : null;
          const scaledChange = quote ? quote.changeAmount * mult : null;
          const flashClass = flashes[item.symbol]
            ? " flash-" + flashes[item.symbol]
            : "";

          return (
            <div key={item.symbol} className={"ticker-card" + flashClass}>
              <div className="ticker-name-group">
                <span className="ticker-name">{item.label}</span>
                {item.label !== item.symbol && (
                  <span className="ticker-symbol">{item.symbol}</span>
                )}
              </div>
              <div className="ticker-price">
                {scaledPrice !== null
                  ? scaledPrice.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  : "---"}
              </div>
              <div className="ticker-percent-col">
                {quote ? (
                  <div
                    className={
                      "ticker-change " + (isPositive ? "positive" : "negative")
                    }
                  >
                    <span>
                      {isPositive ? "+" : ""}
                      {quote.changePercent.toFixed(2)}%
                    </span>
                    <span className="triangle">
                      {isPositive ? "\u25B2" : "\u25BC"}
                    </span>
                  </div>
                ) : (
                  <span className="loading-text">Loading...</span>
                )}
              </div>
              <div className="ticker-amount-col">
                {scaledChange !== null ? (
                  <span
                    className={
                      "ticker-amount " + (isPositive ? "positive" : "negative")
                    }
                  >
                    {scaledChange >= 0 ? "+" : ""}
                    {scaledChange.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                ) : (
                  <span className="loading-text">--</span>
                )}
                {isEditing && (
                  <button
                    className="remove-btn"
                    onClick={() => handleRemoveTicker(item.symbol)}
                    title="Remove ticker"
                  >
                    X
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <footer className="markets-footer">
        <div className="status-group">
          <span className={dotClass} />
          <span>{statusLabel}</span>
          {!isMarketOpen && (
            <button
              className="force-poll-btn"
              onClick={() => setForcePoll(!forcePoll)}
            >
              {forcePoll ? "Pause" : "Poll After-Hours"}
            </button>
          )}
        </div>
        <span>
          Updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : "--:--:--"}
        </span>
      </footer>
    </div>
  );
}
