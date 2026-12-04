import React, { useState, useEffect } from 'react';
import './App.css';
import useMarketData from './hooks/useMarketData';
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

export default function App() {
  const [tickers, setTickers] = useState(() => {
    const saved = localStorage.getItem('markets_now_tickers');
    return saved ? JSON.parse(saved) : DEFAULT_TICKERS;
  });
  const [pollInterval, setPollInterval] = useState(() => {
    const saved = localStorage.getItem('markets_now_interval');
    return saved ? Number(saved) : 30;
  });
  const [expandedSymbol, setExpandedSymbol] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    localStorage.setItem('markets_now_tickers', JSON.stringify(tickers));
  }, [tickers]);

  useEffect(() => {
    localStorage.setItem('markets_now_interval', String(pollInterval));
  }, [pollInterval]);

  const {
    quotes,
    flashes,
    history,
    sessionDate,
    isRefreshing,
    lastUpdated,
    isMarketOpen,
    forcePoll,
    secondsUntilNext,
    toggleForcePoll,
    refreshNow,
    clearHistory,
  } = useMarketData(tickers, pollInterval, setErrorMsg);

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

  const handleClearAllData = () => {
    if (!window.confirm('Clear all saved tickers, settings, and chart history?')) {
      return;
    }
    localStorage.removeItem('markets_now_tickers');
    localStorage.removeItem('markets_now_interval');
    clearHistory();
    setTickers(DEFAULT_TICKERS);
    setPollInterval(30);
    setExpandedSymbol(null);
    setErrorMsg('');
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
          onClearData={handleClearAllData}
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
            sessionDate={sessionDate}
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
        isRefreshing={isRefreshing}
        onToggleForcePoll={toggleForcePoll}
        onRefreshNow={refreshNow}
      />
    </div>
  );
}
