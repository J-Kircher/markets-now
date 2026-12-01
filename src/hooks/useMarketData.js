import { useState, useEffect, useCallback } from 'react';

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

const checkMarketStatus = () => {
  const etTime = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const day = etTime.getDay();
  const mins = etTime.getHours() * 60 + etTime.getMinutes();
  return day >= 1 && day <= 5 && mins >= 570 && mins < 960;
};

export default function useMarketData(tickers, pollInterval, onError) {
  const [history, setHistory] = useState(() => {
    const todayKey = getTodayKey();
    pruneOldHistory(todayKey);
    const savedHist = localStorage.getItem(todayKey);
    return savedHist ? JSON.parse(savedHist) : {};
  });

  const [quotes, setQuotes] = useState({});
  const [flashes, setFlashes] = useState({});
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isMarketOpen, setIsMarketOpen] = useState(true);
  const [forcePoll, setForcePoll] = useState(false);
  const [secondsUntilNext, setSecondsUntilNext] = useState(pollInterval);

  useEffect(() => {
    setSecondsUntilNext(pollInterval);
  }, [pollInterval]);

  const fetchQuotes = useCallback(
    async (ignoreMarketClosed = false) => {
      const open = checkMarketStatus();
      setIsMarketOpen(open);
      if (!open && !forcePoll && !ignoreMarketClosed) return;

      if (!API_KEY) {
        onError('Missing REACT_APP_FINNHUB_KEY in .env file.');
        return;
      }

      setIsRefreshing(true);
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
        onError('');
      } catch (err) {
        onError('Fetch failed: ' + err.message);
      } finally {
        setIsRefreshing(false);
      }
    },
    [tickers, forcePoll, onError]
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

  const refreshNow = () => {
    fetchQuotes(true);
    setSecondsUntilNext(pollInterval);
  };

  return {
    quotes,
    flashes,
    history,
    isRefreshing,
    lastUpdated,
    isMarketOpen,
    forcePoll,
    secondsUntilNext,
    toggleForcePoll: () => setForcePoll((prev) => !prev),
    refreshNow,
  };
}
