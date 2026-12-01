import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import Header from './components/Header';
import CustomizePanel from './components/CustomizePanel';
import TickerCard from './components/TickerCard';
import Footer from './components/Footer';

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
  const etStr = new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York' });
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
    const saved = localStorage.getItem('markets_now_interval');
    return saved ? Number(saved) : 30;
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
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isMarketOpen, setIsMarketOpen] = useState(true);
  const [forcePoll, setForcePoll] = useState(false);
  const [secondsUntilNext, setSecondsUntilNext] = useState(pollInterval);
  const [isEditing, setIsEditing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    localStorage.setItem('markets_now_tickers', JSON.stringify(tickers));
  }, [tickers]);

  useEffect(() => {
    localStorage.setItem('markets_now_interval', String(pollInterval));
    setSecondsUntilNext(pollInterval);
  }, [pollInterval]);

  const checkMarketStatus = () => {
    const etTime = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
    const day = etTime.getDay();
    const mins = etTime.getHours() * 60 + etTime.getMinutes();
    return day >= 1 && day <= 5 && mins >= 570 && mins < 960;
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
            return { symbol: item.symbol, data: await res.json() };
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
            if (list.length === 0 || list[list.length - 1].time !== nowLabel) {
              list.push({ time: nowLabel, price: updatedQuotes[sym].price });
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

  const handleAddTicker = (rawSymbol, rawLabel) => {
    const cleanSymbol = rawSymbol.trim().toUpperCase();
    if (!cleanSymbol) return false;
    if (tickers.some((t) => t.symbol === cleanSymbol)) {
      setErrorMsg(cleanSymbol + ' is already on the board.');
      return false;
    }
    setTickers([...tickers, { symbol: cleanSymbol, label: rawLabel.trim().toUpperCase() || cleanSymbol }]);
    setErrorMsg('');
    return true;
  };

  const handleRemoveTicker = (symbolToRemove) => {
    setTickers(tickers.filter((t) => t.symbol !== symbolToRemove));
    if (expandedSymbol === symbolToRemove) setExpandedSymbol(null);
  };

  const handleReset = () => {
    setTickers(DEFAULT_TICKERS);
    setPollInterval(30);
  };

  const toggleAccordion = (symbol) => {
    if (isEditing) return;
    setExpandedSymbol((prev) => (prev === symbol ? null : symbol));
  };

  const displayDate = (lastUpdated || new Date()).toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: '2-digit',
  });

  return (
    <div className="markets-board">
      <Header
        displayDate={displayDate}
        isEditing={isEditing}
        onToggleEdit={() => setIsEditing(!isEditing)}
      />

      {errorMsg && <div className="error-banner">{errorMsg}</div>}

      {isEditing && (
        <CustomizePanel
          intervalOptions={INTERVAL_OPTIONS}
          pollInterval={pollInterval}
          onChangeInterval={setPollInterval}
          onAddTicker={handleAddTicker}
          onReset={handleReset}
        />
      )}

      <div className="cards-container">
        {tickers.map((item) => (
          <TickerCard
            key={item.symbol}
            item={item}
            quote={quotes[item.symbol]}
            flashDirection={flashes[item.symbol]}
            isOpen={expandedSymbol === item.symbol}
            isEditing={isEditing}
            historyPoints={history[item.symbol] || []}
            onToggle={toggleAccordion}
            onRemove={handleRemoveTicker}
          />
        ))}
      </div>

      <Footer
        isMarketOpen={isMarketOpen}
        forcePoll={forcePoll}
        secondsUntilNext={secondsUntilNext}
        lastUpdated={lastUpdated}
        onToggleForcePoll={() => setForcePoll(!forcePoll)}
      />
    </div>
  );
}
