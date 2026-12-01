import React, { useState, useEffect, useCallback } from 'react';
import './App.css';

const DEFAULT_TICKERS = [
  { symbol: 'DIA', label: 'DOW INDUSTRIALS (ETF)', multiplier: 100 },
  { symbol: 'SPY', label: 'S&P 500 (ETF)', multiplier: 10 },
  { symbol: 'QQQ', label: 'NASDAQ COMPOSITE (QQQ x37)', multiplier: 37 },
  { symbol: 'FEZ', label: 'EURO STOXX 50 (ETF)' },
  { symbol: 'NVDA', label: 'NVIDIA' },
];

const INTERVAL_OPTIONS = [
  { label: '10 seconds', value: 10 },
  { label: '15 seconds', value: 15 },
  { label: '30 seconds', value: 30 },
  { label: '1 minute', value: 60 },
  { label: '5 minutes', value: 300 },
];

const API_KEY = (process.env.REACT_APP_FINNHUB_KEY || '').trim();
const HISTORY_PREFIX = 'markets_now_history_';

const getTodayKey = () => {
  const now = new Date();
  const etStr = now.toLocaleDateString('en-US', { timeZone: 'America/New_York' });
  return HISTORY_PREFIX + etStr;
};

const pruneOldHistory = (todayKey) => {
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith(HISTORY_PREFIX) && key !== todayKey) {
      localStorage.removeItem(key);
    }
  });
};

export default function App() {
  const [tickers, setTickers] = useState(() => {
    const saved = localStorage.getItem('markets_now_tickers');
    return saved ? JSON.parse(saved) : DEFAULT_TICKERS;
  });

  const [pollInterval, setPollInterval] = useState(() => {
    const savedInterval = localStorage.getItem('markets_now_interval');
    return savedInterval ? Number(savedInterval) : 30;
  });

  const [history, setHistory] = useState(() => {
    const todayKey = getTodayKey();
    pruneOldHistory(todayKey);
    const savedHist = localStorage.getItem(todayKey);
    return savedHist ? JSON.parse(savedHist) : {};
  });

  const [quotes, setQuotes] = useState({});
  const [flashes, setFlashes] = useState({});
  const [expandedSymbol, setExpandedSymbol] = useState(null);
  const [hoverIdx, setHoverIdx] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isMarketOpen, setIsMarketOpen] = useState(true);
  const [forcePoll, setForcePoll] = useState(false);
  const [secondsUntilNext, setSecondsUntilNext] = useState(pollInterval);
  const [isEditing, setIsEditing] = useState(false);
  const [newSymbol, setNewSymbol] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    localStorage.setItem('markets_now_tickers', JSON.stringify(tickers));
  }, [tickers]);

  useEffect(() => {
    localStorage.setItem('markets_now_interval', String(pollInterval));
    setSecondsUntilNext(pollInterval);
  }, [pollInterval]);

  const checkMarketStatus = () => {
    const now = new Date();
    const etTime = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }));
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
        setErrorMsg('Missing REACT_APP_FINNHUB_KEY in .env file.');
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
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            return { symbol: item.symbol, data };
          })
        );

        const updatedQuotes = {};
        const nowLabel = new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });

        results.forEach(({ symbol, data }) => {
          if (data && typeof data.c === 'number' && data.c > 0) {
            updatedQuotes[symbol] = {
              price: data.c,
              prevClose: data.pc ?? data.c,
              changeAmount: data.d ?? 0,
              changePercent: data.dp ?? 0,
            };
          }
        });

        setQuotes((prev) => {
          const newFlashes = {};
          Object.keys(updatedQuotes).forEach((sym) => {
            if (prev[sym] && updatedQuotes[sym].price !== prev[sym].price) {
              newFlashes[sym] = updatedQuotes[sym].price > prev[sym].price ? 'up' : 'down';
            }
          });
          if (Object.keys(newFlashes).length > 0) {
            setFlashes(newFlashes);
            setTimeout(() => setFlashes({}), 1000);
          }
          return { ...prev, ...updatedQuotes };
        });

        const todayKey = getTodayKey();
        pruneOldHistory(todayKey);

        setHistory((prevHist) => {
          const nextHist = { ...prevHist };
          Object.keys(updatedQuotes).forEach((sym) => {
            const list = nextHist[sym] ? [...nextHist[sym]] : [];
            const latestPrice = updatedQuotes[sym].price;
            if (list.length === 0 || list[list.length - 1].time !== nowLabel) {
              list.push({ time: nowLabel, price: latestPrice });
            }
            if (list.length > 800) list.shift();
            nextHist[sym] = list;
          });
          localStorage.setItem(todayKey, JSON.stringify(nextHist));
          return nextHist;
        });

        setLastUpdated(new Date());
        setErrorMsg('');
      } catch (err) {
        setErrorMsg('Fetch failed: ' + err.message);
      }
    },
    [tickers, forcePoll]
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
      setErrorMsg(cleanSymbol + ' is already on the board.');
      return;
    }
    setTickers([...tickers, { symbol: cleanSymbol, label: newLabel.trim().toUpperCase() || cleanSymbol }]);
    setNewSymbol('');
    setNewLabel('');
    setErrorMsg('');
  };

  const handleRemoveTicker = (e, symbolToRemove) => {
    e.stopPropagation();
    setTickers(tickers.filter((t) => t.symbol !== symbolToRemove));
    if (expandedSymbol === symbolToRemove) {
      setExpandedSymbol(null);
      setHoverIdx(null);
    }
  };

  const handleReset = () => {
    setTickers(DEFAULT_TICKERS);
    setPollInterval(30);
  };

  const toggleAccordion = (symbol) => {
    if (isEditing) return;
    setHoverIdx(null);
    setExpandedSymbol((prev) => (prev === symbol ? null : symbol));
  };

  const handleChartMouseMove = (e, count) => {
    if (count <= 1) {
      setHoverIdx(0);
      return;
    }
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;

    const svgX = pt.matrixTransform(ctm.inverse()).x;
    const pad = 10;
    const plotWidth = 560 - pad * 2;
    const relX = Math.max(0, Math.min(1, (svgX - pad) / plotWidth));
    setHoverIdx(Math.round(relX * (count - 1)));
  };

  const renderSvgChart = (points, mult, prevClose, isPositive) => {
    const w = 560;
    const h = 110;
    const pad = 10;
    const scaled = points.map((p) => p.price * mult);
    const scaledPrev = prevClose ? prevClose * mult : scaled[0];
    const allVals = [...scaled, scaledPrev];
    const minVal = Math.min(...allVals);
    const maxVal = Math.max(...allVals);
    const span = maxVal - minVal || 1;
    const strokeColor = isPositive ? '#16a34a' : '#dc2626';

    const coords = scaled.map((val, idx) => {
      const x = scaled.length === 1 ? w / 2 : pad + (idx / (scaled.length - 1)) * (w - pad * 2);
      const y = h - pad - ((val - minVal) / span) * (h - pad * 2);
      return { x, y };
    });

    const coordStr = coords.map((c) => c.x.toFixed(1) + ',' + c.y.toFixed(1)).join(' ');
    const prevY = (h - pad - ((scaledPrev - minVal) / span) * (h - pad * 2)).toFixed(1);
    const areaPoints = pad + ',' + (h - pad) + ' ' + coordStr + ' ' + (w - pad) + ',' + (h - pad);
    const activePoint = hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : null;
    const activeData = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;
    const firstTime = points[0] ? points[0].time : '';
    const lastTime = points[points.length - 1] ? points[points.length - 1].time : '';

    return (
      <div className="chart-box">
        <div className="chart-meta">
          <span>High: {Math.max(...scaled).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          <span>Low: {Math.min(...scaled).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          <span>Prev Close: {scaledPrev.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          {activeData ? (
            <span className="chart-hover-readout">
              {activeData.time}: {(activeData.price * mult).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          ) : (
            <span>{points.length} ticks today</span>
          )}
        </div>
        <svg viewBox={'0 0 ' + w + ' ' + h} className="intraday-svg" onMouseMove={(e) => handleChartMouseMove(e, points.length)} onMouseLeave={() => setHoverIdx(null)}>
          <line x1={pad} y1={prevY} x2={w - pad} y2={prevY} stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="1.2" />
          {scaled.length > 1 && <polygon points={areaPoints} fill={strokeColor} fillOpacity="0.14" />}
          {scaled.length > 1 ? <polyline fill="none" stroke={strokeColor} strokeWidth="2.5" points={coordStr} /> : <circle cx={w / 2} cy={prevY} r="4.5" fill={strokeColor} />}
          {activePoint && (
            <g>
              <line x1={activePoint.x} y1={pad} x2={activePoint.x} y2={h - pad} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={activePoint.x} cy={activePoint.y} r="4.5" fill={strokeColor} stroke="#ffffff" strokeWidth="1.5" />
            </g>
          )}
        </svg>
        <div className="chart-times">
          <span>{firstTime}</span>
          <span>{lastTime}</span>
        </div>
      </div>
    );
  };

  const displayDate = (lastUpdated || new Date()).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' });
  const dotClass = isMarketOpen ? 'status-dot active' : forcePoll ? 'status-dot active' : 'status-dot closed';
  let statusLabel = 'MARKETS CLOSED (PAUSED)';
  if (isMarketOpen) statusLabel = 'MARKET OPEN - LIVE (' + secondsUntilNext + 's)';
  else if (forcePoll) statusLabel = 'AFTER-HOURS POLLING (' + secondsUntilNext + 's)';

  return (
    <div className="markets-board">
      <header className="markets-header">
        <div>
          <div className="date-banner"><span className="date-text">{displayDate}</span></div>
          <h1 className="board-title">MARKETS NOW</h1>
        </div>
        <button className="edit-toggle-btn" onClick={() => setIsEditing(!isEditing)}>
          {isEditing ? 'Done' : 'Customize'}
        </button>
      </header>

      {errorMsg && <div className="error-banner">{errorMsg}</div>}

      {isEditing && (
        <div className="customize-panel">
          <form onSubmit={handleAddTicker} className="add-ticker-form">
            <input type="text" placeholder="Symbol (e.g., AAPL)" value={newSymbol} onChange={(e) => setNewSymbol(e.target.value)} maxLength={10} required />
            <input type="text" placeholder="Display Name (optional)" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} maxLength={28} />
            <button type="submit">Add</button>
            <button type="button" className="reset-btn" onClick={handleReset}>Reset Default</button>
          </form>
          <div className="interval-row">
            <label htmlFor="interval-select">Refresh Interval:</label>
            <select id="interval-select" value={pollInterval} onChange={(e) => setPollInterval(Number(e.target.value))}>
              {INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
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
          const flashClass = flashes[item.symbol] ? ' flash-' + flashes[item.symbol] : '';
          const isOpen = expandedSymbol === item.symbol;
          const tickerPoints = history[item.symbol] || [];

          return (
            <div key={item.symbol} className={'ticker-wrapper' + (isOpen ? ' expanded' : '')}>
              <div className={'ticker-card clickable' + flashClass} onClick={() => toggleAccordion(item.symbol)}>
                <div className="ticker-name-group">
                  <span className="chevron">{isOpen ? '\u25BE' : '\u25B8'}</span>
                  <span className="ticker-name">{item.label}</span>
                  {item.label !== item.symbol && <span className="ticker-symbol">{item.symbol}</span>}
                </div>
                <div className="ticker-price">
                  {scaledPrice !== null ? scaledPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '---'}
                </div>
                <div className="ticker-percent-col">
                  {quote ? (
                    <div className={'ticker-change ' + (isPositive ? 'positive' : 'negative')}>
                      <span>{isPositive ? '+' : ''}{quote.changePercent.toFixed(2)}%</span>
                      <span className="triangle">{isPositive ? '\u25B2' : '\u25BC'}</span>
                    </div>
                  ) : (
                    <span className="loading-text">Loading...</span>
                  )}
                </div>
                <div className="ticker-amount-col">
                  {scaledChange !== null ? (
                    <span className={'ticker-amount ' + (isPositive ? 'positive' : 'negative')}>
                      {scaledChange >= 0 ? '+' : ''}{scaledChange.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  ) : (
                    <span className="loading-text">--</span>
                  )}
                  {isEditing && (
                    <button className="remove-btn" onClick={(e) => handleRemoveTicker(e, item.symbol)} title="Remove ticker">X</button>
                  )}
                </div>
              </div>

              {isOpen && (
                <div className="accordion-panel">
                  {tickerPoints.length > 0 ? renderSvgChart(tickerPoints, mult, quote ? quote.prevClose : null, isPositive) : <div className="chart-empty">Waiting for first live quote...</div>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <footer className="markets-footer">
        <div className="status-group">
          <span className={dotClass} />
          <span>{statusLabel}</span>
          {!isMarketOpen && (
            <button className="force-poll-btn" onClick={() => setForcePoll(!forcePoll)}>
              {forcePoll ? 'Pause' : 'Poll After-Hours'}
            </button>
          )}
        </div>
        <span>Updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : '--:--:--'}</span>
      </footer>
    </div>
  );
}
